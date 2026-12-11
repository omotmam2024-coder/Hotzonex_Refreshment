import { useApp } from "../AppData.jsx";
import { batchCalc, isOwing } from "../../lib/calc.js";
import { dmy, fmt, plural } from "../../lib/format.js";
import { Button } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

function Tile({ title, meta, onPrint, disabled, feature, tone }) {
  return (
    <div className={`card tile${feature ? " tile--feature" : ""}`} style={disabled ? { opacity: 0.6 } : undefined}>
      <div style={{ minWidth: 0 }}>
        <div className="tile__name">{title}</div>
        <div className={`tile__meta${tone ? ` t-${tone}` : ""}`}>{meta}</div>
      </div>
      <Button variant={feature ? "primary" : undefined} size={feature ? undefined : "sm"} icon="print" disabled={disabled} onClick={onPrint}>Print</Button>
    </div>
  );
}

/** Choose what to print. */
export function ReportsView() {
  const { batches, dailies, credits, customers, print } = useApp();
  if (!batches.length && !dailies.length && !credits.length) return (
    <EmptyState icon="print" title="Nothing to print yet">Add stock, record a day's sales or give credit, and your reports will be ready here.</EmptyState>
  );
  const debtors = customers.filter(isOwing).length;
  return (
    <>
      <div className="section__head"><h2 className="section__title">Business reports</h2></div>
      <div className="tiles">
        <Tile feature title="Daily sales and cash" disabled={!dailies.length} onPrint={() => print({ type: "daily" })}
          meta={`Every trading day: sales, credit, cash and profit (${plural(dailies.length, "day")})`} />
        <Tile feature title="Outstanding debts" disabled={debtors === 0} onPrint={() => print({ type: "debtors" })}
          meta={debtors > 0 ? `${plural(debtors, "customer")} owe you money` : "Nobody owes you right now"} />
        <Tile feature title="Stock summary" disabled={!batches.length} onPrint={() => print({ type: "summary" })}
          meta={`All ${plural(batches.length, "stock batch", "stock batches")}, with totals and margins`} />
      </div>

      {customers.length > 0 && (
        <div className="section">
          <div className="section__head"><h2 className="section__title">Customer statements</h2><span className="section__meta">{plural(customers.length, "customer")}</span></div>
          <div className="tiles">
            {customers.map(c => (
              <Tile key={c.name} title={c.name} tone={c.outstanding > 0 ? "warn" : undefined}
                meta={c.outstanding > 0 ? `Owes SSP ${fmt(c.outstanding)}` : "Settled"} onPrint={() => print({ type: "statement", name: c.name })} />
            ))}
          </div>
        </div>
      )}

      {batches.length > 0 && (
        <div className="section">
          <div className="section__head"><h2 className="section__title">Stock purchase plans</h2><span className="section__meta">{plural(batches.length, "batch", "batches")}</span></div>
          <div className="tiles">
            {batches.map(b => (
              <Tile key={b.id} title={b.name} meta={`${dmy(b.date)}, spent SSP ${fmt(batchCalc(b).spent)}`} onPrint={() => print({ type: "batch", batch: b })} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
