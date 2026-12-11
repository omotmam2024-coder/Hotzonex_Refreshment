import { useState } from "react";
import { useApp } from "../AppData.jsx";
import { canDo } from "../../lib/auth.js";
import { customerLedger } from "../../lib/calc.js";
import { fmt, niceDate, plural } from "../../lib/format.js";
import { Modal, ConfirmDialog } from "../../components/ui/Modal.jsx";
import { Button, IconButton } from "../../components/ui/Button.jsx";
import { Badge } from "../../components/ui/Badge.jsx";
import { Field } from "../../components/ui/Field.jsx";
import { Banner } from "../../components/ui/Feedback.jsx";

/** One customer's ledger with running balance. */
export function CustomerLedger({ name }) {
  const { credits, user, setDialog, go, print, editCustomer, customers, askDelete } = useApp();
  const { rows, phone, balance } = customerLedger(credits, name);
  const close = () => setDialog(null);
  const startEntry = kind => { close(); go("creditEntry", { preset: { customer: name, phone, kind } }); };
  const customer = customers.find(c => c.name === name);
  const edit = canDo(user, "canEdit"), del = canDo(user, "canDelete");

  return (
    <Modal wide title={name} onClose={close}
      headExtra={edit && customer && <IconButton icon="edit" label="Edit name or phone" onClick={() => editCustomer(customer, name)} />}
      footer={<><Button icon="print" onClick={() => { close(); print({ type: "statement", name }); }}>Print statement</Button><span className="spacer" /><Button onClick={close}>Close</Button></>}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
        <span className="t-muted">{phone || "No phone saved"}</span>
        <div style={{ textAlign: "right" }}>
          <div className="stat__label">{balance > 0 ? "Owes" : "Balance"}</div>
          <div className={`stat__value ${balance > 0 ? "t-warn" : "t-pos"}`}>{fmt(Math.max(0, balance))}<span className="stat__unit">SSP</span></div>
        </div>
      </div>
      {edit && (
        <div className="grid-2" style={{ gap: 8, marginBottom: 16 }}>
          <Button icon="add" onClick={() => startEntry("credit")}>Give credit</Button>
          <Button variant="pay" icon="check" onClick={() => startEntry("payment")}>Record payment</Button>
        </div>
      )}
      <div className="ledger">
        {rows.slice().reverse().map(({ e, bal }) => {
          const isPay = e.kind === "payment";
          const detail = (e.items || []).length > 0 ? e.items.map(it => `${fmt(it.qty)}× ${it.name}`).join(", ") : e.note;
          return (
            <div key={e.id} className="ledger__row">
              <div className="ledger__main">
                <div className="row"><Badge tone={isPay ? "pos" : "warn"}>{isPay ? "Paid" : "Credit"}</Badge><span className="t-muted">{niceDate(e.date)}</span></div>
                {detail && <div className="ledger__detail">{detail}</div>}
              </div>
              <div className="ledger__amt">
                <strong className={isPay ? "t-pos" : undefined}>{isPay ? "−" : "+"}{fmt(e.amount)}</strong>
                <span>balance {fmt(bal)}</span>
              </div>
              {edit && <IconButton icon="edit" label="Edit entry" onClick={() => { close(); go("creditEntry", { entry: e }); }} />}
              {del && <IconButton icon="trash" label="Delete entry" danger onClick={() => askDelete("credit", e, name)} />}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/** Rename a customer / change their phone across all of their entries. */
export function EditCustomer({ customer }) {
  const { setDialog, saveCustomer } = useApp();
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cancel = () => setDialog(null);
  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter the customer's name.");
    setBusy(true); setError("");
    try { await saveCustomer(customer.name, name.trim(), phone.trim()); }
    catch (err) { console.error(err); setError("Could not save the change. Check your connection and try again."); setBusy(false); }
  }
  return (
    <Modal title="Edit customer" onClose={cancel}
      footer={<><Button onClick={cancel} disabled={busy}>Cancel</Button><Button variant="primary" busy={busy} onClick={submit}>{busy ? "Saving…" : "Save changes"}</Button></>}>
      <form onSubmit={submit} className="stack">
        <p>Changes the name and phone on all {plural(customer.count, "entry", "entries")} for this customer.</p>
        <Field label="Name" value={name} autoFocus onValue={v => { setName(v); setError(""); }} />
        <Field label="Phone (optional)" type="tel" value={phone} placeholder="09xx…" onValue={setPhone} />
        {error && <Banner tone="error">{error}</Banner>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

const DELETE_TITLE = { stock: "Delete this stock?", daily: "Delete this day's sales?", credit: "Delete this entry?", customer: "Delete this customer?" };

/** Confirms any delete in the app. */
export function DeleteDialog({ kind, row, reopen }) {
  const { setDialog, confirmDelete } = useApp();
  const n = (row.items || []).length;
  let body;
  if (kind === "daily") body = <><strong>{niceDate(row.date)}</strong> and its {plural(n, "item")} will be deleted.</>;
  else if (kind === "credit") body = <>This {row.kind === "payment" ? "payment" : "credit"} of <strong>SSP {fmt(row.amount)}</strong> for {row.customer} on {niceDate(row.date)} will be deleted.</>;
  else if (kind === "customer") body = <>All <strong>{plural(row.count, "entry", "entries")}</strong> for <strong>{row.name}</strong> will be deleted{row.outstanding > 0 && <>, clearing the <strong>SSP {fmt(row.outstanding)}</strong> they owe</>}.</>;
  else body = <><strong>{row.name}</strong> and its {plural(n, "item")} will be deleted.</>;
  return (
    <ConfirmDialog title={DELETE_TITLE[kind]} onCancel={() => setDialog(reopen ? { type: "customer", name: reopen } : null)} onConfirm={() => confirmDelete({ kind, row, reopen })}>
      <p>{body} This can't be undone.</p>
    </ConfirmDialog>
  );
}
