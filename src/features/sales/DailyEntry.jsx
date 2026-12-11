import { useMemo } from "react";
import { useApp } from "../AppData.jsx";
import { creditDb, dailyDb, firstRow, friendlyError } from "../../lib/db.js";
import { dailyCalc, saleItemCalc } from "../../lib/calc.js";
import { fmt, normKey, nv, todayStr, uid } from "../../lib/format.js";
import { FormPage, FormSection, useDraft } from "../../components/forms/FormPage.jsx";
import { LineItemsEditor } from "../../components/forms/LineItemsEditor.jsx";
import { Field } from "../../components/ui/Field.jsx";
import { Icon } from "../../components/ui/Icon.jsx";

const blankSale = () => ({ id: uid(), name: "", qtySold: "", sellPrice: "", costPrice: "" });
const blankCreditLine = () => ({ id: uid(), name: "", amount: "" });
const str = v => String(v ?? "");
const toDraft = (d, linked) => {
  const credits = (linked || []).map(e => ({ id: e.id || uid(), name: e.customer || "", amount: str(e.amount) }));
  return d
    ? { id: d.id, date: d.date || "", note: d.note || "", expenses: str(d.expenses),
        items: (d.items || []).map(it => ({ id: it.id || uid(), name: it.name, qtySold: str(it.qtySold), sellPrice: str(it.sellPrice), costPrice: str(it.costPrice) })), credits }
    : { id: null, date: todayStr(), note: "", expenses: "", items: [blankSale()], credits: [] };
};

/** Record one trading day: items sold, expenses, and anyone who drank on credit. */
export function DailyEntry({ day }) {
  const { go, products, productOptions, customerOptions, levelByName, credits, dailyTable, creditTable, flash } = useApp();
  const isEdit = Boolean(day);
  const linked = useMemo(() => (day ? (credits || []).filter(e => e.daily_id === day.id && e.kind !== "payment") : []), [day, credits]);
  const { draft, set, error, setError, busy, run } = useDraft(() => toDraft(day, linked));
  const prodByName = useMemo(() => new Map(products.map(p => [normKey(p.name), p])), [products]);

  // Cost per piece is automatic: read it from the matching stock product,
  // falling back to the cost stored on the row (old records) when the item isn't in stock.
  const matchOf = it => prodByName.get(normKey(it.name));
  const costFor = it => { const p = matchOf(it); return p ? nv(p.costPrice) : nv(it.costPrice); };
  const t = dailyCalc({ ...draft, items: draft.items.map(it => ({ ...it, costPrice: costFor(it) })) });
  const creditTotal = draft.credits.reduce((s, c) => s + (c.name.trim() ? nv(c.amount) : 0), 0);
  const cash = t.revenue - creditTotal;

  // picking a known product fills its sell price (only while blank)
  const onPick = (it, key, value) => {
    if (key !== "name") return { ...it, [key]: value };
    const p = prodByName.get(normKey(value));
    return p ? { ...it, name: value, sellPrice: it.sellPrice || str(p.sellPrice || "") } : { ...it, name: value };
  };

  const save = () => {
    const items = draft.items.filter(it => it.name.trim() !== "").map(it => ({ id: it.id, name: it.name.trim(), qtySold: nv(it.qtySold), sellPrice: nv(it.sellPrice), costPrice: costFor(it) }));
    const creditLines = draft.credits.filter(c => c.name.trim() !== "" && nv(c.amount) > 0).map(c => ({ customer: c.name.trim(), amount: nv(c.amount) }));
    if (!draft.date) return setError("Pick the date for these sales.");
    if (items.length === 0) return setError("Add at least one item that you sold.");
    run(async () => {
      const payload = { date: draft.date, note: draft.note.trim() || null, expenses: nv(draft.expenses), items };
      try {
        const rows = isEdit ? await dailyDb.patch(draft.id, payload) : await dailyDb.insert(payload);
        const dayRow = firstRow(rows, { ...payload, id: draft.id || uid() });
        // sync this day's on-credit lines into the Credit Book: drop the old linked ones, insert the new
        const removedIds = linked.map(e => e.id);
        await Promise.all(removedIds.map(id => creditDb.remove(id)));
        const inserted = await Promise.all(creditLines.map(cl => creditDb.insert({
          customer: cl.customer, phone: null, date: dayRow.date || payload.date, kind: "credit",
          amount: cl.amount, note: "From daily sales", items: [], daily_id: dayRow.id })));
        dailyTable.upsert(dayRow);
        creditTable.removeIds(removedIds);
        creditTable.upsertMany(inserted.map(r => firstRow(r)).filter(Boolean));
      } catch (e) { return friendlyError(e); }
      flash(isEdit ? "Day updated" : "Day saved");
      go("daily");
    });
  };

  return (
    <FormPage backLabel="Back to daily sales" onCancel={() => go("daily")} error={error} busy={busy}
      saveLabel={isEdit ? "Save changes" : "Save day"} onSave={save}
      figures={[
        { label: "Cash in", value: cash },
        { label: "You make", value: t.takeHome, tone: t.takeHome >= 0 ? "pos" : "neg", signed: true },
        { label: "Sales", value: t.revenue, tone: "info" },
        { label: "On credit", value: creditTotal, tone: creditTotal > 0 ? "warn" : undefined },
      ]}>
      <FormSection title="Day details">
        <div className="field-grid">
          <Field label="Date" type="date" value={draft.date} onValue={v => set("date", v)} />
          <Field label="Note (optional)" value={draft.note} placeholder="e.g. busy Friday" onValue={v => set("note", v)} />
          <Field label="Day's expenses (SSP)" number value={draft.expenses} onValue={v => set("expenses", v)} />
        </div>
      </FormSection>

      <FormSection title="Items sold" meta={`${draft.items.length} line${draft.items.length === 1 ? "" : "s"}`} plain>
        <LineItemsEditor items={draft.items} onChange={v => set("items", v)} blank={blankSale} onPick={onPick}
          fields={[
            { key: "name", label: "Item sold", kind: "name", options: productOptions, placeholder: "Item sold (e.g. Tusker)" },
            { key: "qtySold", label: "Qty sold", kind: "number" },
            { key: "sellPrice", label: "Sell price / piece", kind: "number" },
          ]}
          results={it => {
            const known = !!matchOf(it) || nv(it.costPrice) > 0, cost = costFor(it), c = saleItemCalc({ ...it, costPrice: cost });
            return [
              { label: known ? "Cost / piece (from stock)" : "Cost / piece", value: known ? cost : (it.name.trim() ? "Not in stock" : "—"), tone: known ? undefined : "warn" },
              { label: "Money in", value: c.revenue, tone: "info" },
              { label: "Profit", value: c.profit, tone: c.profit >= 0 ? "pos" : "neg" },
            ];
          }}
          notes={it => {
            if (!it.name.trim()) return null;
            const known = !!matchOf(it) || nv(it.costPrice) > 0;
            const st = levelByName.get(normKey(it.name)), remain = st ? st.remaining : null, over = remain != null && nv(it.qtySold) > remain;
            return (<>
              {!known && <div className="line__note"><Icon name="alert" size={14} className="t-warn" /> Pick the item from the list, or add it under Add stock, so its cost is known.</div>}
              {remain != null && (
                <div className={`line__note${over ? " t-neg" : ""}`}>
                  <Icon name="box" size={14} className={over ? "t-neg" : remain <= 0 ? "t-warn" : undefined} />
                  {over ? `Only ${fmt(remain)} left in stock, but you're recording ${fmt(it.qtySold)} sold.`
                    : remain <= 0 ? "Out of stock. Record a stock purchase first." : `${fmt(remain)} left in stock`}
                </div>)}
            </>);
          }} />
      </FormSection>

      <FormSection title="Taken on credit" meta={<>owed today: <strong className={creditTotal > 0 ? "t-warn" : undefined}>{fmt(creditTotal)}</strong></>} plain>
        {draft.credits.length === 0 && <p className="t-muted" style={{ marginBottom: 12 }}>Everyone paid cash. If a customer drank but couldn't pay, add them here and the amount goes into the Credit book.</p>}
        <LineItemsEditor items={draft.credits} onChange={v => set("credits", v)} blank={blankCreditLine} tone="warn" addLabel="Put a customer on credit"
          fields={[
            { key: "name", label: "Customer", kind: "name", options: customerOptions, placeholder: "Customer (e.g. John Deng)" },
            { key: "amount", label: "On credit (SSP)", kind: "number" },
          ]} />
        {creditTotal > t.revenue && <div className="line__note t-warn"><Icon name="alert" size={14} /> Credit given is more than today's sales. Check the amounts.</div>}
      </FormSection>
    </FormPage>
  );
}
