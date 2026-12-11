import { useApp } from "../AppData.jsx";
import { batchCalc, batchTotals } from "../../lib/calc.js";
import { canDo } from "../../lib/auth.js";
import { dmy, fmt, pct, plural, shortDate, signed } from "../../lib/format.js";
import { Stats, Stat, Strip } from "../../components/ui/Stat.jsx";
import { BarChartCard } from "../../components/ui/Chart.jsx";
import { DataTable } from "../../components/ui/Table.jsx";
import { RowActions } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

const short = s => (s.length > 12 ? s.slice(0, 11) + "…" : s);

/** Every stock purchase: what it cost, what it should sell for, and the profit. */
export function StockDashboard() {
  const { batches, user, go, askDelete, print } = useApp();
  const t = batchTotals(batches);
  const edit = canDo(user, "canEdit"), del = canDo(user, "canDelete");

  if (batches.length === 0) return (
    <EmptyState icon="box" title="No stock recorded yet">
      Add a batch of stock you bought and this page works out your costs, expected sales and profit.
    </EmptyState>
  );

  const chart = [...batches].reverse().map(b => { const c = batchCalc(b); return { name: b.date ? shortDate(b.date) : short(b.name), Cost: c.spent, Sales: c.sales }; });
  const columns = [
    { key: "name", label: "Stock", lead: true, cell: b => <><div className="strong clip">{b.name}</div><div className="sub">{dmy(b.date)}</div></> },
    { key: "items", label: "Items", align: "r", cell: b => (b.items || []).length, foot: null },
    { key: "spent", label: "Spent", align: "r", cell: b => fmt(batchCalc(b).spent), foot: fmt(t.spent) },
    { key: "sales", label: "Expected sales", align: "r", cell: b => <span className="t-info">{fmt(batchCalc(b).sales)}</span>, foot: <span className="t-info">{fmt(t.sales)}</span> },
    { key: "take", label: "Take-home", align: "r", cell: b => { const v = batchCalc(b).takeHome; return <span className={v >= 0 ? "t-pos" : "t-neg"}>{signed(v)}</span>; }, foot: <span className={t.takeHome >= 0 ? "t-pos" : "t-neg"}>{signed(t.takeHome)}</span> },
    { key: "margin", label: "Margin", align: "r", cell: b => pct(batchCalc(b).margin), foot: pct(t.margin) },
    { key: "act", label: "", className: "actions", cell: b => <RowActions onPrint={() => print({ type: "batch", batch: b })} onEdit={edit && (() => go("stockEntry", { batch: b }))} onDelete={del && (() => askDelete("stock", b))} /> },
  ];
  columns[0].foot = plural(batches.length, "batch", "batches");

  return (
    <>
      <Stats>
        <Stat label="Spent on stock" value={t.spent} />
        <Stat label="Expected sales" value={t.sales} tone="info" />
        <Stat label="Profit on stock" value={t.profit} tone="brand" />
        <Stat label="Take-home profit" value={t.takeHome} tone={t.takeHome >= 0 ? "pos" : "neg"} note="after other expenses" />
      </Stats>
      <Strip items={[
        ["Profit margin", pct(t.margin), "brand"],
        ["Other expenses (rent, transport, staff)", `SSP ${fmt(t.expenses)}`, "neg"],
        ["Batches recorded", batches.length],
      ]} />
      <div className="section">
        <BarChartCard title="Cost and expected sales per batch" data={chart}
          series={[{ key: "Cost", name: "Cost", color: "amber" }, { key: "Sales", name: "Expected sales", color: "teal" }]} />
      </div>
      <div className="section">
        <div className="section__head"><h2 className="section__title">Stock batches</h2></div>
        <DataTable columns={columns} rows={batches} foot minWidth={760} />
      </div>
    </>
  );
}
