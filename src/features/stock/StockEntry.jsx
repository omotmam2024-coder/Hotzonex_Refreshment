import { useApp } from "../AppData.jsx";
import { stockDb, firstRow, friendlyError } from "../../lib/db.js";
import { batchCalc, itemCalc } from "../../lib/calc.js";
import { fmt, nv, todayStr, uid } from "../../lib/format.js";
import { FormPage, FormSection, useDraft } from "../../components/forms/FormPage.jsx";
import { LineItemsEditor } from "../../components/forms/LineItemsEditor.jsx";
import { Field } from "../../components/ui/Field.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Icon } from "../../components/ui/Icon.jsx";

const blankItem = () => ({ id: uid(), name: "", unitsBought: "", costPerUnit: "", piecesPerUnit: "", pricePerPiece: "" });
const str = v => String(v ?? "");
const toDraft = b => b
  ? { id: b.id, name: b.name, date: b.date || "", capital: str(b.capital), expenses: str(b.expenses),
      items: (b.items || []).map(it => ({ id: it.id || uid(), name: it.name, unitsBought: str(it.unitsBought), costPerUnit: str(it.costPerUnit), piecesPerUnit: str(it.piecesPerUnit), pricePerPiece: str(it.pricePerPiece) })) }
  : { id: null, name: "", date: todayStr(), capital: "", expenses: "", items: [blankItem()] };
const cleanItems = items => items.filter(it => it.name.trim() !== "").map(it => ({
  id: it.id, name: it.name.trim(), unitsBought: nv(it.unitsBought), costPerUnit: nv(it.costPerUnit), piecesPerUnit: nv(it.piecesPerUnit), pricePerPiece: nv(it.pricePerPiece) }));
// the in-progress form as a batch (numbers) — for printing a market shopping plan before saving
const draftToBatch = d => ({ name: d.name.trim() || d.date || "Stock plan", date: d.date || null, capital: nv(d.capital), expenses: nv(d.expenses), items: cleanItems(d.items) });

const FIELDS = [
  { key: "name", label: "Item", kind: "name", placeholder: "e.g. Tusker" },
  { key: "unitsBought", label: "Units bought", kind: "number" },
  { key: "costPerUnit", label: "Cost / unit", kind: "number" },
  { key: "piecesPerUnit", label: "Pieces / unit", kind: "number" },
  { key: "pricePerPiece", label: "Sell price / piece", kind: "number" },
];

/** Record a stock purchase (or edit one). */
export function StockEntry({ batch }) {
  const { go, stockTable, flash, print, products } = useApp();
  const isEdit = Boolean(batch);
  const { draft, set, error, setError, busy, run } = useDraft(() => toDraft(batch));
  const t = batchCalc(draft);
  const fields = [{ ...FIELDS[0], options: products.map(p => ({ name: p.name })) }, ...FIELDS.slice(1)];

  const save = () => {
    const items = cleanItems(draft.items);
    if (!draft.name.trim() && !draft.date) return setError("Give this stock a name or pick a date.");
    if (items.length === 0) return setError("Add at least one item with a name.");
    run(async () => {
      const payload = { name: draft.name.trim() || draft.date, date: draft.date || null, capital: nv(draft.capital), expenses: nv(draft.expenses), items };
      try {
        const rows = isEdit ? await stockDb.patch(draft.id, payload) : await stockDb.insert(payload);
        stockTable.upsert(firstRow(rows, { ...payload, id: draft.id || uid() }));
      } catch (e) { return friendlyError(e); }
      flash(isEdit ? "Stock updated" : "Stock saved");
      go("stock");
    });
  };

  return (
    <FormPage backLabel="Back to stock & profit" onCancel={() => go("stock")} error={error} busy={busy}
      saveLabel={isEdit ? "Save changes" : "Save stock"} onSave={save}
      extraActions={<Button icon="print" disabled={busy} onClick={() => print({ type: "batch", batch: draftToBatch(draft) })} title="Print a shopping list to take to the market"><span className="hide-mobile">Print plan</span></Button>}
      figures={[
        { label: "Take-home", value: t.takeHome, tone: t.takeHome >= 0 ? "pos" : "neg", signed: true },
        { label: "Spent", value: t.spent },
        { label: "Expected sales", value: t.sales, tone: "info" },
      ]}>
      <FormSection title="Purchase details">
        <div className="capital">
          <Field label={<><Icon name="wallet" size={16} /> Money available before buying (SSP)</>} size="lg" number value={draft.capital} placeholder="e.g. 2,000,000" onValue={v => set("capital", v)} />
          {nv(draft.capital) > 0 && (
            <div className="capital__foot">
              <span className="t-muted">Buying {fmt(t.spent)}{t.expenses > 0 ? ` + expenses ${fmt(t.expenses)}` : ""}</span>
              <strong className={t.remaining >= 0 ? "t-pos" : "t-neg"}>
                {t.remaining >= 0 ? `Cash left: SSP ${fmt(t.remaining)}` : `Over budget by SSP ${fmt(-t.remaining)}`}
              </strong>
            </div>
          )}
        </div>
        <div className="field-grid">
          <Field label="Stock name" value={draft.name} placeholder="e.g. Week of 9 June" onValue={v => set("name", v)} />
          <Field label="Date bought" type="date" value={draft.date} onValue={v => set("date", v)} />
          <Field label="Other expenses (SSP)" number value={draft.expenses} onValue={v => set("expenses", v)} hint="Transport, loading, market fees" />
        </div>
      </FormSection>
      <FormSection title="Items bought" meta={`${draft.items.length} line${draft.items.length === 1 ? "" : "s"}`} plain>
        <LineItemsEditor table items={draft.items} onChange={v => set("items", v)} blank={blankItem} fields={fields}
          results={it => { const c = itemCalc(it); return [
            { label: "Total cost", value: c.totalCost },
            { label: "Pieces", value: c.totalPieces },
            { label: "Expected sales", value: c.expectedSales, tone: "info" },
            { label: "Profit", value: c.profit, tone: c.profit >= 0 ? "pos" : "neg" },
          ]; }}
          totals={[{ label: "Total cost", value: t.spent }, { label: "Pieces", value: t.pieces }, { label: "Expected sales", value: t.sales, tone: "info" }, { label: "Profit", value: t.profitOnStock, tone: t.profitOnStock >= 0 ? "pos" : "neg" }]} />
      </FormSection>
    </FormPage>
  );
}
