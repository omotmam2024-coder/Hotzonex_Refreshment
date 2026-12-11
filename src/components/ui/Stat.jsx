import { fmt } from "../../lib/format.js";

/** A row of headline figures in one bordered band. */
export function Stats({ children }) { return <div className="stats">{children}</div>; }

export function Stat({ label, value, unit = "SSP", tone, note }) {
  return (
    <div className="stat">
      <div className="stat__label">{label}</div>
      <div className={`stat__value${tone ? ` t-${tone}` : ""}`}>
        {typeof value === "number" ? fmt(value) : value}{unit && <span className="stat__unit">{unit}</span>}
      </div>
      {note && <div className="stat__note">{note}</div>}
    </div>
  );
}

/** Secondary figures in a single card. items: [label, value, tone?] */
export function Strip({ items, lead }) {
  return (
    <div className="card strip">
      {lead && <div className="strip__item"><div className="strip__label">&nbsp;</div><div className="strip__value">{lead}</div></div>}
      {items.map(([label, value, tone]) => (
        <div key={label} className="strip__item">
          <div className="strip__label">{label}</div>
          <div className={`strip__value${tone ? ` t-${tone}` : ""}`}>{typeof value === "number" ? fmt(value) : value}</div>
        </div>
      ))}
    </div>
  );
}

/** Small label/value well used in forms. */
export function Readout({ label, value, tone }) {
  return (
    <div className="readout">
      <div className="readout__label">{label}</div>
      <div className={`readout__value${tone ? ` t-${tone}` : ""}`}>{typeof value === "number" ? fmt(value) : value}</div>
    </div>
  );
}
