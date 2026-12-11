import { useState } from "react";
import { useApp } from "../AppData.jsx";
import { canDo } from "../../lib/auth.js";
import { creditByDay, dailyCalc, dailySeries, daysIn, itemLeaders, saleItemCalc, sumDays } from "../../lib/calc.js";
import { cleanName, fmt, niceDate, plural, shortDate, signed, todayStr } from "../../lib/format.js";
import { Stats, Stat, Strip } from "../../components/ui/Stat.jsx";
import { BarChartCard } from "../../components/ui/Chart.jsx";
import { DataTable } from "../../components/ui/Table.jsx";
import { Badge, SegTabs } from "../../components/ui/Badge.jsx";
import { RowActions } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";
import { Icon } from "../../components/ui/Icon.jsx";

/** Ranked items with bars. Shared by Daily sales and the Overview. */
export function Leaderboard({ items, detail }) {
  if (items.length === 0) return <p className="t-muted">No sales yet.</p>;
  const top = items[0].revenue;
  return (
    <div className="bars">
      {items.map((it, i) => (
        <div key={it.name}>
          <div className="bar__top">
            <span className={`bar__rank${i === 0 ? " bar__rank--1" : ""}`}>{i + 1}</span>
            <span className="bar__name">{it.name}</span>
            <span className="bar__val">{fmt(it.revenue)}</span>
          </div>
          <div className="bar__track"><div className="bar__fill" style={{ width: `${top > 0 ? Math.max(4, (it.revenue / top) * 100) : 0}%` }} /></div>
          {detail && <div className="bar__sub">{fmt(it.qty)} sold, {fmt(it.profit)} profit</div>}
        </div>
      ))}
    </div>
  );
}

const PERIODS = { all: "yet", month: "this month", today: "today" };

/** Every trading day: sales, credit, cash and profit. */
export function DailySales() {
  const { dailies, credits, user, go, askDelete } = useApp();
  const [period, setPeriod] = useState("all");
  const edit = canDo(user, "canEdit"), del = canDo(user, "canDelete");

  if (dailies.length === 0) return (
    <EmptyState icon="cash" title="No daily sales yet">
      At the end of each day, record what you sold. You'll see what you made that day and which item sells best.
    </EmptyState>
  );

  const crMap = creditByDay(credits);
  const today = todayStr();
  const todayT = sumDays(daysIn(dailies, "today"), crMap);
  const monthT = sumDays(daysIn(dailies, "month"), crMap);
  const chart = dailySeries(dailies, crMap).map(d => ({ name: shortDate(d.date), "Money in": d.revenue, Profit: d.profit }));
  const shown = daysIn(dailies, period);
  const g = sumDays(shown, crMap);
  const tone = v => (v >= 0 ? "t-pos" : "t-neg");

  const columns = [
    { key: "date", label: "Date", lead: true, foot: plural(shown.length, "day"), cell: d => (
      <><span className="strong">{niceDate(d.date)}</span>{d.date === today && <> <Badge tone="brand">Today</Badge></>}{d.note && <div className="sub">{d.note}</div>}</>) },
    { key: "qty", label: "Sold", align: "r", foot: fmt(g.qty), cell: d => fmt(dailyCalc(d).qty) },
    { key: "best", label: "Best seller", className: "clip", cell: d => {
      const top = (d.items || []).map(it => ({ name: cleanName(it.name), ...saleItemCalc(it) })).sort((a, b) => b.revenue - a.revenue)[0];
      return top ? top.name : "—"; } },
    { key: "sales", label: "Sales", align: "r", foot: <span className="t-info">{fmt(g.revenue)}</span>, cell: d => <span className="t-info">{fmt(dailyCalc(d).revenue)}</span> },
    { key: "credit", label: "On credit", align: "r", foot: <span className={g.credit > 0 ? "t-warn" : "t-muted"}>{fmt(g.credit)}</span>, cell: d => { const cr = crMap.get(d.id) || 0; return cr > 0 ? <span className="t-warn">{fmt(cr)}</span> : <span className="t-muted">—</span>; } },
    { key: "cash", label: "Cash", align: "r", foot: fmt(g.cash), cell: d => fmt(dailyCalc(d).revenue - (crMap.get(d.id) || 0)) },
    { key: "take", label: "You make", align: "r", foot: <span className={tone(g.takeHome)}>{signed(g.takeHome)}</span>, cell: d => { const v = dailyCalc(d).takeHome; return <strong className={tone(v)}>{signed(v)}</strong>; } },
    { key: "act", label: "", className: "actions", cell: d => <RowActions onEdit={edit && (() => go("dailyEntry", { day: d }))} onDelete={del && (() => askDelete("daily", d))} /> },
  ];

  return (
    <>
      <Stats>
        <Stat label="Today's sales" value={todayT.revenue} tone="info" />
        <Stat label="Today on credit" value={todayT.credit} tone={todayT.credit > 0 ? "warn" : undefined} />
        <Stat label="Today's cash in" value={todayT.cash} />
        <Stat label="Today you make" value={todayT.takeHome} tone={todayT.takeHome >= 0 ? "pos" : "neg"} />
      </Stats>
      <Strip lead="This month" items={[
        ["Sales", monthT.revenue, "info"], ["On credit", monthT.credit, "warn"], ["Cash in", monthT.cash], ["You make", monthT.takeHome, monthT.takeHome >= 0 ? "pos" : "neg"],
      ]} />
      <div className="section grid-3-2">
        <BarChartCard title="Money in and profit per day" data={chart}
          series={[{ key: "Money in", name: "Money in", color: "blue" }, { key: "Profit", name: "Profit", color: "teal" }]} />
        <div className="card card--pad">
          <div className="card__head"><h3 className="card__title"><Icon name="trophy" size={16} /> Best sellers</h3><span className="section__meta">by money in</span></div>
          <Leaderboard items={itemLeaders(dailies).slice(0, 6)} detail />
        </div>
      </div>
      <div className="section">
        <div className="section__head">
          <h2 className="section__title">Daily records</h2>
          <SegTabs label="Period" value={period} onChange={setPeriod}
            tabs={[{ id: "all", label: "All", count: dailies.length }, { id: "month", label: "This month" }, { id: "today", label: "Today" }]} />
        </div>
        {shown.length === 0
          ? <EmptyState inline>No sales recorded {PERIODS[period]}.</EmptyState>
          : <DataTable columns={columns} rows={shown} foot minWidth={720} />}
      </div>
    </>
  );
}
