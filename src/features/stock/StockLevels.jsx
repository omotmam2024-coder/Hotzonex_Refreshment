import { useApp } from "../AppData.jsx";
import { fmt, plural } from "../../lib/format.js";
import { DataTable } from "../../components/ui/Table.jsx";
import { StockBadge, stockTone } from "../../components/ui/Badge.jsx";
import { Banner, EmptyState } from "../../components/ui/Feedback.jsx";

/** Restock banner — shared by Overview and Stock levels. */
export function RestockBanner({ compact }) {
  const { levels, go } = useApp();
  const short = levels.filter(r => r.status !== "ok");
  if (short.length === 0) return null;
  const out = short.filter(r => r.status === "out").length, low = short.length - out;
  const names = short.slice(0, 4).map(r => compact ? `${r.name} (${r.remaining <= 0 ? "out" : `${fmt(r.remaining)} left`})` : r.name).join(", ") + (short.length > 4 ? "…" : "");
  return (
    <Banner title={`${plural(short.length, "item")} need restocking`}
      action={compact && <button className="link" onClick={() => go("levels")}>See stock levels</button>}>
      {!compact && <>{out > 0 && <strong className="t-neg">{out} out of stock</strong>}{out > 0 && low > 0 && ", "}{low > 0 && <strong className="t-warn">{low} running low</strong>}: </>}
      {names}
    </Banner>
  );
}

/** Live inventory: pieces bought minus pieces sold. */
export function StockLevels() {
  const { levels } = useApp();
  if (levels.length === 0) return (
    <EmptyState icon="box" title="No stock yet">
      Add stock you bought. As you record daily sales, this page shows what's left and warns you when an item runs low.
    </EmptyState>
  );
  const columns = [
    { key: "name", label: "Item", lead: true, cell: r => <span className="strong">{r.name}</span> },
    { key: "bought", label: "Bought", align: "r", cell: r => <span className="t-muted">{fmt(r.bought)}</span> },
    { key: "sold", label: "Sold", align: "r", cell: r => <span className="t-muted">{fmt(r.sold)}</span> },
    { key: "left", label: "Remaining", align: "r", cell: r => <strong className={`t-${stockTone(r.status)}`}>{fmt(r.remaining)}{r.perUnit > 0 && r.status !== "out" && <span className="t-muted" style={{ fontWeight: 400 }}> pcs</span>}</strong> },
    { key: "status", label: "Status", cell: r => <StockBadge status={r.status}>{r.status === "low" ? `Low, ${fmt(r.remaining)} left` : undefined}</StockBadge> },
  ];
  return (
    <>
      <RestockBanner />
      <div className="section__head"><h2 className="section__title">Stock on hand</h2><span className="section__meta">{plural(levels.length, "item")}</span></div>
      <DataTable columns={columns} rows={levels} rowKey={r => r.name} />
      <p className="footnote">Remaining = pieces bought in stock minus pieces sold in daily sales. "Low" means less than one carton left.</p>
    </>
  );
}
