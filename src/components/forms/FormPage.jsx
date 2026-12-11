import { useState } from "react";
import { Icon } from "../ui/Icon.jsx";
import { Button } from "../ui/Button.jsx";
import { Banner } from "../ui/Feedback.jsx";
import { fmt } from "../../lib/format.js";

/** Draft state for an entry form: draft, set(key, value), and the save/busy/error cycle. */
export function useDraft(init) {
  const [draft, setDraft] = useState(init);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key, value) => { setDraft(d => ({ ...d, [key]: value })); setError(""); };
  /** run(fn): fn returns nothing on success, or throws / returns an error string. */
  async function run(fn) {
    setError(""); setBusy(true);
    try { const msg = await fn(); if (msg) { setError(msg); setBusy(false); } }
    catch (e) { console.error(e); setError(e.friendly || String(e.message || e)); setBusy(false); }
  }
  return { draft, set, setDraft, error, setError, busy, run };
}

/**
 * Layout for every entry screen: back link, body, error, and a sticky bar with live
 * figures and the Cancel / Save buttons. figures: [{label, value, tone?, signed?}]
 */
export function FormPage({ backLabel, onCancel, error, busy, figures = [], saveLabel, onSave, extraActions, children }) {
  return (
    <div className="form-page">
      <button type="button" className="back" onClick={onCancel}><Icon name="back" size={16} /> {backLabel}</button>
      {children}
      {error && <Banner tone="error" className="form-error">{error}</Banner>}
      <div className="savebar">
        <div className="savebar__inner">
          <div className="savebar__figs">
            {figures.map(f => (
              <div key={f.label} className="savebar__fig">
                <span>{f.label}</span>
                <strong className={f.tone ? `t-${f.tone}` : undefined}>{f.signed && f.value >= 0 ? "+" : ""}{typeof f.value === "number" ? fmt(f.value) : f.value}</strong>
              </div>
            ))}
          </div>
          {extraActions}
          <Button className="hide-mobile" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button variant="primary" icon="check" busy={busy} onClick={onSave}>{busy ? "Saving…" : saveLabel}</Button>
        </div>
      </div>
    </div>
  );
}

/** A titled group of fields in a card. */
export function FormSection({ title, meta, children, plain }) {
  return (
    <section className="section" style={{ marginTop: 0, marginBottom: 24 }}>
      {title && (
        <div className="section__head">
          <h2 className="section__title">{title}</h2>
          {meta && <span className="section__meta">{meta}</span>}
        </div>
      )}
      {plain ? children : <div className="card card--pad">{children}</div>}
    </section>
  );
}
