import { useEffect } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { Mark } from "../../components/brand/Logo.jsx";
import { fmt } from "../../lib/format.js";

/** White paper preview over the app; when printed only the paper shows. */
export function PrintFrame({ onClose, children }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.classList.add("printing");
    return () => { window.removeEventListener("keydown", k); document.body.classList.remove("printing"); };
  }, [onClose]);
  return (
    <div className="print-overlay" role="dialog" aria-modal="true" aria-label="Print preview">
      <div className="print-bar no-print">
        <span className="print-bar__title">Print preview</span>
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" icon="print" onClick={() => window.print()}>Print or save PDF</Button>
      </div>
      <article className="paper">{children}</article>
    </div>
  );
}

export function ReportHeader({ title }) {
  const now = new Date();
  return (
    <header className="paper__head">
      <div className="paper__brand">
        <Mark size={44} mono />
        <div>
          <div className="paper__name">Hotzonex Refreshment Centre</div>
          <div className="paper__soft">Juba, South Sudan. All amounts in SSP.</div>
        </div>
      </div>
      <div className="paper__printed">
        <div>Printed</div>
        <strong>{now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</strong>
        <div>{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
      </div>
      <h1 className="paper__title">{title}</h1>
    </header>
  );
}

/** Report table. right = indexes of numeric columns; total = optional bold last row. */
export function ReportTable({ head, rows, right = [], total }) {
  const cell = (c, i) => <td key={i} className={right.includes(i) ? "r" : undefined}>{c}</td>;
  return (
    <div className="paper__scroll">
      <table className="paper__table">
        <thead><tr>{head.map((h, i) => <th key={i} className={right.includes(i) ? "r" : undefined}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map(cell)}</tr>)}</tbody>
        {total && <tfoot><tr>{total.map(cell)}</tr></tfoot>}
      </table>
    </div>
  );
}

/** Key/value list with an emphasised last line. */
export function Summary({ title, lines, final }) {
  return (
    <div>
      {title && <h2 className="paper__h2">{title}</h2>}
      {lines.map(([k, v]) => <div key={k} className="paper__kv"><span>{k}</span><span>{v}</span></div>)}
      {final && <div className="paper__kv paper__kv--final"><span>{final[0]}</span><span className={final[2]}>{final[1]}</span></div>}
    </div>
  );
}

/** Row of headline figures at the foot of a report. items: [label, value] */
export function Figures({ items }) {
  return <div className="paper__figs">{items.map(([k, v]) => <div key={k}><div className="paper__soft">{k}</div><strong>{typeof v === "number" ? `SSP ${fmt(v)}` : v}</strong></div>)}</div>;
}

export const Signatures = ({ left, right }) => <div className="paper__sign"><span>{left}: ____________________</span><span>{right}: ____________________</span></div>;
