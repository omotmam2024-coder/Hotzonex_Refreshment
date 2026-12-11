import { useApp } from "../AppData.jsx";
import { batchCalc, batchTotals, creditByDay, customerLedger, dailyCalc, isOwing, itemCalc } from "../../lib/calc.js";
import { cleanName, dmy, fmt, money, nv, pct, plural, signed, todayStr } from "../../lib/format.js";
import { Figures, ReportHeader, ReportTable, Signatures, Summary } from "./Print.jsx";

// One batch → a market shopping plan + the expected result
export function BatchReport({ batch }) {
  const t = batchCalc(batch);
  return (
    <>
      <ReportHeader title="Stock purchase plan" />
      <div className="paper__meta">
        <div><div className="paper__soft">Stock</div><strong>{batch.name}</strong></div>
        <div><div className="paper__soft">Date</div><strong>{dmy(batch.date)}</strong></div>
        <div className="r"><div className="paper__soft">Money available</div><strong className="paper__brandtext">{money(t.capital)}</strong></div>
      </div>
      <ReportTable head={["#", "Item", "Units", "Cost / unit", "Total cost", "Actually paid"]} right={[2, 3, 4, 5]}
        rows={(batch.items || []).map((it, i) => [i + 1, it.name, fmt(it.unitsBought), fmt(it.costPerUnit), fmt(itemCalc(it).totalCost), "__________"])}
        total={["", "Total stock cost", "", "", money(t.spent), ""]} />
      <div className="paper__cols">
        <Summary title="Money at the market" lines={[["Stock cost", money(t.spent)], ["Other expenses", money(t.expenses)], ["Total to spend", money(t.toSpend)], ["Money available", money(t.capital)]]}
          final={[t.remaining >= 0 ? "Cash left over" : "Over budget by", money(Math.abs(t.remaining)), t.remaining >= 0 ? "pos" : "neg"]} />
        <Summary title="Expected after selling" lines={[["Total pieces", fmt(t.pieces)], ["Expected sales", money(t.sales)], ["Profit on stock", money(t.profitOnStock)], ["Profit margin", pct(t.margin)]]}
          final={["Take-home profit", money(t.takeHome), t.takeHome >= 0 ? "pos" : "neg"]} />
      </div>
      <Signatures left="Bought by" right="Signature" />
    </>
  );
}

// All batches → a business summary
export function SummaryReport({ batches }) {
  const g = batchTotals(batches);
  return (
    <>
      <ReportHeader title="Stock summary report" />
      <ReportTable head={["Stock", "Date", "Spent", "Expected sales", "Take-home", "Margin"]} right={[2, 3, 4, 5]}
        rows={batches.map(b => { const t = batchCalc(b); return [b.name, dmy(b.date), fmt(t.spent), fmt(t.sales), signed(t.takeHome), pct(t.margin)]; })}
        total={["Total", plural(batches.length, "batch", "batches"), fmt(g.spent), fmt(g.sales), signed(g.takeHome), pct(g.margin)]} />
      <Figures items={[["Money spent", g.spent], ["Expected sales", g.sales], ["Other expenses", g.expenses], ["Take-home profit", g.takeHome]]} />
    </>
  );
}

// Daily takings → a sales & cash report (what came in, what went on credit)
export function DailyReport({ dailies, credits }) {
  const crMap = creditByDay(credits);
  const rows = [...dailies].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const g = { qty: 0, sales: 0, credit: 0, cash: 0, take: 0 };
  const body = rows.map(d => {
    const t = dailyCalc(d), cr = crMap.get(d.id) || 0, cash = t.revenue - cr;
    g.qty += t.qty; g.sales += t.revenue; g.credit += cr; g.cash += cash; g.take += t.takeHome;
    return [dmy(d.date), fmt(t.qty), fmt(t.revenue), cr > 0 ? fmt(cr) : "—", fmt(cash), signed(t.takeHome)];
  });
  const span = rows.length ? `${dmy(rows[0].date)} to ${dmy(rows[rows.length - 1].date)}` : "—";
  return (
    <>
      <ReportHeader title="Daily sales and cash report" />
      <p className="paper__soft paper__lead">Period <strong>{span}</strong>, {plural(rows.length, "trading day")}</p>
      <ReportTable head={["Date", "Sold", "Sales", "On credit", "Cash in", "Take-home"]} right={[1, 2, 3, 4, 5]} rows={body}
        total={["Total", fmt(g.qty), fmt(g.sales), fmt(g.credit), fmt(g.cash), signed(g.take)]} />
      <Figures items={[["Total sales", g.sales], ["Cash collected", g.cash], ["Given on credit", g.credit], ["Take-home profit", g.take]]} />
    </>
  );
}

// All customers who owe → a debtors list
export function DebtorsReport({ customers }) {
  const custs = customers.filter(isOwing);
  const total = custs.reduce((s, c) => s + c.outstanding, 0);
  return (
    <>
      <ReportHeader title="Outstanding debts" />
      <p className="paper__soft paper__lead">As of {dmy(todayStr())}, <strong>{plural(custs.length, "customer")}</strong> owing</p>
      {custs.length === 0 ? <p className="paper__soft">No outstanding debts. Everyone has paid.</p> : (
        <ReportTable head={["#", "Customer", "Phone", "Taken", "Paid", "Owes"]} right={[3, 4, 5]}
          rows={custs.map((c, i) => [i + 1, c.name, c.phone || "—", fmt(c.taken), fmt(c.paid), fmt(c.outstanding)])}
          total={["", "Total owed", "", "", "", money(total)]} />
      )}
    </>
  );
}

// One customer → a statement they can keep (ledger + balance due)
export function CustomerStatement({ name, entries }) {
  const { rows, phone, balance } = customerLedger(entries, name);
  return (
    <>
      <ReportHeader title="Customer statement" />
      <div className="paper__meta">
        <div><div className="paper__soft">Customer</div><strong className="paper__big">{cleanName(name)}</strong>{phone && <div className="paper__soft">{phone}</div>}</div>
        <div className="r"><div className="paper__soft">Statement date</div><strong>{dmy(todayStr())}</strong></div>
      </div>
      <ReportTable head={["Date", "Details", "Credit", "Payment", "Balance"]} right={[2, 3, 4]}
        rows={rows.map(({ e, bal }) => {
          const isPay = e.kind === "payment";
          const detail = isPay ? (e.note || "Payment received")
            : (e.note || ((e.items && e.items.length) ? e.items.map(it => `${fmt(it.qty)}× ${cleanName(it.name)}`).join(", ") : "Drinks on credit"));
          return [dmy(e.date), detail, isPay ? "—" : fmt(e.amount), isPay ? fmt(e.amount) : "—", fmt(bal)];
        })} />
      <div className="paper__kv paper__kv--final paper__kv--rule">
        <span>{balance > 0 ? "Balance due" : balance < 0 ? "We owe the customer" : "Fully settled"}</span>
        <span className={balance > 0 ? "neg" : "pos"}>{money(Math.abs(nv(balance)))}</span>
      </div>
      <Signatures left="Customer signature" right="Served by" />
    </>
  );
}

/** Picks the report the app asked to print. */
export function ActiveReport() {
  const { report, batches, dailies, credits, customers } = useApp();
  switch (report.type) {
    case "summary": return <SummaryReport batches={batches} />;
    case "daily": return <DailyReport dailies={dailies} credits={credits} />;
    case "debtors": return <DebtorsReport customers={customers} />;
    case "statement": return <CustomerStatement name={report.name} entries={credits} />;
    default: return <BatchReport batch={report.batch} />;
  }
}
