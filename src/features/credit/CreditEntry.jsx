import { useMemo } from "react";
import { useApp } from "../AppData.jsx";
import { creditDb, firstRow, friendlyError } from "../../lib/db.js";
import { fmt, normKey, nv, todayStr, uid } from "../../lib/format.js";
import { FormPage, FormSection, useDraft } from "../../components/forms/FormPage.jsx";
import { LineItemsEditor } from "../../components/forms/LineItemsEditor.jsx";
import { Field, Input } from "../../components/ui/Field.jsx";
import { Combobox } from "../../components/ui/Combobox.jsx";

const blankItem = () => ({ id: uid(), name: "", qty: "", price: "" });
const str = v => String(v ?? "");
const toDraft = (e, preset) => e
  ? { id: e.id, customer: e.customer || "", phone: e.phone || "", date: e.date || "", kind: e.kind || "credit", amount: str(e.amount), note: e.note || "",
      items: (e.items || []).map(it => ({ id: it.id || uid(), name: it.name || "", qty: str(it.qty), price: str(it.price) })) }
  : { id: null, customer: preset?.customer || "", phone: preset?.phone || "", date: todayStr(), kind: preset?.kind || "credit", amount: "", note: "", items: [blankItem()] };

/** Give credit or record a payment. */
export function CreditEntry({ entry, preset }) {
  const { go, products, productOptions, customerOptions, customers, creditTable, flash } = useApp();
  const isEdit = Boolean(entry);
  const { draft, set, error, setError, busy, run } = useDraft(() => toDraft(entry, preset));
  const prodByName = useMemo(() => new Map(products.map(p => [normKey(p.name), p])), [products]);

  const isCredit = draft.kind === "credit";
  const named = draft.items.filter(it => it.name.trim() !== "");
  const itemsAmount = named.reduce((s, it) => s + nv(it.qty) * nv(it.price), 0);
  const hasItems = named.length > 0;
  const amount = isCredit ? (hasItems ? itemsAmount : nv(draft.amount)) : nv(draft.amount);
  const who = draft.customer.trim() || "customer";

  const pickCustomer = v => {
    set("customer", v);
    const known = customers.find(c => normKey(c.name) === normKey(v));
    if (known?.phone && !draft.phone) set("phone", known.phone);
  };
  const onPick = (it, key, value) => {
    if (key !== "name") return { ...it, [key]: value };
    const p = prodByName.get(normKey(value));
    return p ? { ...it, name: value, price: it.price || str(p.sellPrice || "") } : { ...it, name: value };
  };

  const save = () => {
    if (!draft.customer.trim()) return setError("Enter the customer's name.");
    if (!(amount > 0)) return setError(isCredit ? "Enter an amount, or add the items they took." : "Enter the amount received.");
    if (!draft.date) return setError("Pick a date.");
    const items = isCredit ? named.map(it => ({ id: it.id, name: it.name.trim(), qty: nv(it.qty), price: nv(it.price) })) : [];
    run(async () => {
      const payload = { customer: draft.customer.trim(), phone: draft.phone.trim() || null, date: draft.date, kind: draft.kind, amount, note: draft.note.trim() || null, items };
      try {
        const rows = isEdit ? await creditDb.patch(draft.id, payload) : await creditDb.insert(payload);
        creditTable.upsert(firstRow(rows, { ...payload, id: draft.id || uid() }));
      } catch (e) { return friendlyError(e); }
      flash(isEdit ? "Entry updated" : isCredit ? "Credit recorded" : "Payment recorded");
      go("credit");
    });
  };

  return (
    <FormPage backLabel="Back to credit book" onCancel={() => go("credit")} error={error} busy={busy}
      saveLabel={isEdit ? "Save changes" : isCredit ? "Record credit" : "Record payment"} onSave={save}
      figures={[{ label: isCredit ? `Credit to ${who}` : `Payment from ${who}`, value: `${isCredit ? "+" : "−"}${fmt(amount)} SSP`, tone: isCredit ? "warn" : "pos" }]}>
      <FormSection title="Customer">
        <div className="kind-toggle" role="group" aria-label="Entry type">
          <button type="button" data-kind="credit" aria-pressed={isCredit} onClick={() => set("kind", "credit")}>Credit given</button>
          <button type="button" data-kind="payment" aria-pressed={!isCredit} onClick={() => set("kind", "payment")}>Payment received</button>
        </div>
        <div className="field-grid field-grid--2-1-1">
          <Field label="Customer">{id => <Combobox id={id} value={draft.customer} onValue={pickCustomer} options={customerOptions} placeholder="e.g. John Deng" />}</Field>
          <Field label="Phone (optional)" type="tel" value={draft.phone} placeholder="09xx…" onValue={v => set("phone", v)} />
          <Field label="Date" type="date" value={draft.date} onValue={v => set("date", v)} />
        </div>
      </FormSection>

      {isCredit && (
        <FormSection title="What they took" meta="optional" plain>
          <LineItemsEditor items={draft.items} onChange={v => set("items", v)} blank={blankItem} onPick={onPick}
            fields={[
              { key: "name", label: "Item taken", kind: "name", options: productOptions, placeholder: "Item taken (e.g. Tusker)" },
              { key: "qty", label: "Qty", kind: "number" },
              { key: "price", label: "Price / piece", kind: "number" },
            ]}
            results={it => [{ label: "Line total", value: nv(it.qty) * nv(it.price) }]} />
        </FormSection>
      )}

      <FormSection>
        <div className="field-grid field-grid--1-2">
          <Field label={isCredit ? "Amount owed (SSP)" : "Amount received (SSP)"} hint={isCredit && hasItems ? "Worked out from the items" : undefined}>
            {id => isCredit && hasItems
              ? <div id={id} className="input input--lg input--readonly">{fmt(itemsAmount)}</div>
              : <Input id={id} size="lg" number value={draft.amount} onValue={v => set("amount", v)} />}
          </Field>
          <Field label="Note (optional)" value={draft.note} placeholder={isCredit ? "e.g. promised to pay Friday" : "e.g. part payment"} onValue={v => set("note", v)} />
        </div>
      </FormSection>
    </FormPage>
  );
}
