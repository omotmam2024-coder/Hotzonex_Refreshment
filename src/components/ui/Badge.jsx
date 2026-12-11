/** tone: pos | neg | warn | info | brand */
export function Badge({ tone, children }) {
  return <span className={`badge${tone ? ` badge--${tone}` : ""}`}>{children}</span>;
}

export function DebtBadge({ outstanding }) {
  if (outstanding > 0.0001) return <Badge tone="warn">Owes</Badge>;
  if (outstanding < -0.0001) return <Badge tone="info">Overpaid</Badge>;
  return <Badge tone="pos">Settled</Badge>;
}

const STOCK = { out: ["neg", "Out of stock"], low: ["warn", "Low"], ok: ["pos", "In stock"] };
export const stockTone = s => STOCK[s][0];
export function StockBadge({ status, children }) {
  return <Badge tone={STOCK[status][0]}>{children || STOCK[status][1]}</Badge>;
}

/** Segmented filter. tabs: [{id, label, count?}] */
export function SegTabs({ tabs, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {tabs.map(t => (
        <button key={t.id} type="button" className="seg__btn" aria-pressed={t.id === value} onClick={() => onChange(t.id)}>
          {t.label}{t.count != null && <span className="seg__count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
