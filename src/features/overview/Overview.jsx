import { useApp } from "../AppData.jsx";
import { batchTotals, creditByDay, creditTotals, dailySeries, daysIn, isOwing, itemLeaders, sumDays } from "../../lib/calc.js";
import { fmt, niceDate, shortDate, signed, todayStr } from "../../lib/format.js";
import { Stats, Stat, Strip } from "../../components/ui/Stat.jsx";
import { BarChartCard } from "../../components/ui/Chart.jsx";
import { Icon } from "../../components/ui/Icon.jsx";
import { Leaderboard } from "../sales/DailySales.jsx";
import { RestockBanner } from "../stock/StockLevels.jsx";

const longToday = () => new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Today's till: the first thing the owner sees each day. */
function Till({ today, owed, lowCount, onCredit, onLevels }) {
  const recorded = today.revenue > 0 || today.qty > 0;
  return (
    <section className="till" aria-label="Today">
      <div className="till__main">
        <div className="till__date">{longToday()}</div>
        <div className="till__label">{recorded ? "Taken in today" : "Nothing recorded for today yet"}</div>
        <div className="till__amount">{fmt(today.revenue)}<span className="till__currency">SSP</span></div>
        <div className="till__split">
          <span>Cash <strong>{fmt(today.cash)}</strong></span>
          <span>On credit <strong className={today.credit > 0 ? "t-warn" : undefined}>{fmt(today.credit)}</strong></span>
        </div>
      </div>
      <div className="till__side">
        <div className="till__line"><span>You make today</span><strong className={today.takeHome >= 0 ? "t-pos" : "t-neg"}>{signed(today.takeHome)}</strong></div>
        <button type="button" className="till__line link-row" onClick={onCredit}><span>Owed to you</span><strong className={owed > 0 ? "t-warn" : "t-pos"}>{fmt(owed)}</strong></button>
        <button type="button" className="till__line link-row" onClick={onLevels}><span>Items to restock</span><strong className={lowCount > 0 ? "t-warn" : "t-pos"}>{lowCount}</strong></button>
      </div>
    </section>
  );
}

export function Overview() {
  const { batches, dailies, credits, customers, levels, go, openCustomer } = useApp();
  const crMap = creditByDay(credits);
  const todayT = sumDays(daysIn(dailies, "today"), crMap);
  const monthT = sumDays(daysIn(dailies, "month"), crMap);
  const ctot = creditTotals(credits);
  const stock = batchTotals(batches);
  const chart = dailySeries(dailies, crMap).map(d => ({ name: shortDate(d.date), Sales: d.revenue, Cash: d.cash }));
  const debtors = customers.filter(isOwing).slice(0, 5);
  const month = new Date(todayStr() + "T00:00:00").toLocaleDateString("en-GB", { month: "long" });

  return (
    <>
      <RestockBanner compact />
      <Till today={todayT} owed={ctot.outstanding} lowCount={levels.filter(r => r.status !== "ok").length} onCredit={() => go("credit")} onLevels={() => go("levels")} />

      <div className="section">
        <div className="section__head"><h2 className="section__title">{month} so far</h2></div>
        <Stats>
          <Stat label="Sales" value={monthT.revenue} tone="info" />
          <Stat label="Cash in" value={monthT.cash} />
          <Stat label="You make" value={monthT.takeHome} tone={monthT.takeHome >= 0 ? "pos" : "neg"} />
          <Stat label="Owed to you" value={ctot.outstanding} tone={ctot.outstanding > 0 ? "warn" : "pos"} note={`${ctot.owing} ${ctot.owing === 1 ? "customer" : "customers"}`} />
        </Stats>
        <Strip items={[["Spent on stock (all time)", stock.spent], ["Expected profit on that stock", stock.profit, "pos"]]} />
      </div>

      <div className="section">
        <BarChartCard title="Sales and cash collected, last 14 trading days" data={chart} empty="No daily sales yet. Use Record day to add your first."
          series={[{ key: "Sales", name: "Sales", color: "blue" }, { key: "Cash", name: "Cash", color: "teal" }]} />
      </div>

      <div className="section grid-2">
        <div className="card card--pad">
          <div className="card__head"><h3 className="card__title"><Icon name="trophy" size={16} /> Best sellers</h3><button className="link" onClick={() => go("daily")}>Daily sales</button></div>
          <Leaderboard items={itemLeaders(dailies).slice(0, 5)} />
        </div>
        <div className="card card--pad">
          <div className="card__head"><h3 className="card__title"><Icon name="people" size={16} /> Who owes you</h3><button className="link" onClick={() => go("credit")}>Credit book</button></div>
          {debtors.length === 0 ? <p className="t-muted">Nobody owes you right now.</p> : (
            <div className="people">
              {debtors.map(c => (
                <button key={c.name} type="button" className="person" onClick={() => openCustomer(c.name)}>
                  <div style={{ minWidth: 0 }}><div className="person__name">{c.name}</div><div className="person__meta">last entry {niceDate(c.lastDate)}</div></div>
                  <strong className="t-warn num">{fmt(c.outstanding)}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
