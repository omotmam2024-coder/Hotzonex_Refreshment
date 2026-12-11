// Business maths. These functions are carried over verbatim from the original App.jsx
// so every total in the redesigned app matches what the business saw before.
import { nv, normKey, cleanName, todayStr } from "./format.js";

// ── Stock batches: each item = {name, unitsBought, costPerUnit, piecesPerUnit, pricePerPiece}
export const itemCalc = (it) => {
  const totalCost   = nv(it.unitsBought) * nv(it.costPerUnit);
  const totalPieces = nv(it.unitsBought) * nv(it.piecesPerUnit);
  const expectedSales = totalPieces * nv(it.pricePerPiece);
  return { totalCost, totalPieces, expectedSales, profit: expectedSales - totalCost };
};
export const batchCalc = (b) => {
  let spent=0, sales=0, pieces=0;
  (b.items||[]).forEach(it=>{ const c=itemCalc(it); spent+=c.totalCost; sales+=c.expectedSales; pieces+=c.totalPieces; });
  const profitOnStock = sales - spent;
  const expenses = nv(b.expenses);
  const capital = nv(b.capital);
  return { spent, sales, pieces, profitOnStock, expenses, capital,
    toSpend: spent + expenses,
    remaining: capital - spent - expenses,
    takeHome: profitOnStock - expenses,
    margin: sales>0 ? profitOnStock/sales : 0 };
};
/** Sum of batchCalc across many batches (used by the stock dashboard and the summary report). */
export const batchTotals = (batches) => {
  const t=(batches||[]).reduce((a,b)=>{ const c=batchCalc(b);
    a.spent+=c.spent; a.sales+=c.sales; a.profit+=c.profitOnStock; a.expenses+=c.expenses; a.takeHome+=c.takeHome; return a;
  },{spent:0,sales:0,profit:0,expenses:0,takeHome:0});
  return { ...t, margin: t.sales>0 ? t.profit/t.sales : 0 };
};

// ── Daily sales: each item = {name, qtySold, sellPrice, costPrice}
export const saleItemCalc = (it) => {
  const qty=nv(it.qtySold), revenue=qty*nv(it.sellPrice), cost=qty*nv(it.costPrice);
  return { qty, revenue, cost, profit: revenue-cost };
};
export const dailyCalc = (d) => {
  let revenue=0, cost=0, qty=0;
  (d.items||[]).forEach(it=>{ const c=saleItemCalc(it); revenue+=c.revenue; cost+=c.cost; qty+=c.qty; });
  const grossProfit=revenue-cost, expenses=nv(d.expenses);
  return { revenue, cost, qty, grossProfit, expenses, takeHome: grossProfit-expenses, margin: revenue>0 ? grossProfit/revenue : 0 };
};

/** Credit given per day, from Credit Book entries linked to a daily_sales row. */
export function creditByDay(credits){
  const m=new Map();
  (credits||[]).forEach(e=>{ if(e.daily_id && e.kind!=="payment") m.set(e.daily_id,(m.get(e.daily_id)||0)+nv(e.amount)); });
  return m;
}
/** Totals over a set of days: sales, take-home, qty, credit and cash (sales − credit). */
export function sumDays(days, creditMap){
  return (days||[]).reduce((a,d)=>{ const t=dailyCalc(d), cr=creditMap.get(d.id)||0;
    a.revenue+=t.revenue; a.takeHome+=t.takeHome; a.qty+=t.qty; a.credit+=cr; a.cash+=t.revenue-cr; return a;
  },{revenue:0,takeHome:0,qty:0,credit:0,cash:0});
}
/** Days in the given period ("all" | "month" | "today"). */
export function daysIn(dailies, period){
  const today=todayStr(), ym=today.slice(0,7);
  return (dailies||[]).filter(d=>period==="today"?d.date===today:period==="month"?String(d.date||"").startsWith(ym):true);
}
/** Each item aggregated across every day, best sellers first. */
export function itemLeaders(dailies){
  const lb=new Map();
  (dailies||[]).forEach(d=>(d.items||[]).forEach(it=>{
    const nm=cleanName(it.name); if(!nm) return; const key=normKey(nm);
    const c=saleItemCalc(it); const e=lb.get(key)||{name:nm,qty:0,revenue:0,profit:0};
    e.qty+=c.qty; e.revenue+=c.revenue; e.profit+=c.profit; lb.set(key,e);
  }));
  return [...lb.values()].sort((a,b)=>b.revenue-a.revenue);
}
/** Per-date series for the last `n` trading days, oldest → newest. */
export function dailySeries(dailies, creditMap, n=14){
  const byDay=new Map();
  (dailies||[]).forEach(d=>{ if(!d.date) return; const t=dailyCalc(d), cr=creditMap.get(d.id)||0;
    const e=byDay.get(d.date)||{revenue:0,profit:0,cash:0};
    e.revenue+=t.revenue; e.profit+=t.takeHome; e.cash+=t.revenue-cr; byDay.set(d.date,e); });
  return [...byDay.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-n).map(([date,v])=>({date,...v}));
}

// Known products derived from stock batches → powers the daily picker (remembers price & cost-per-piece).
// When a product appears in several batches, keep the prices from the most recent batch.
export function productsFromBatches(batches){
  const map=new Map();
  (batches||[]).forEach(b=>{ const bdate=String(b.date||"");
    (b.items||[]).forEach(it=>{
      const name=(it.name||"").trim(); if(!name) return;
      const key=normKey(name); const prev=map.get(key);
      if(prev && String(prev._date)>=bdate) return;          // already have prices from a newer (or same) batch
      const pieces=nv(it.piecesPerUnit), costPiece=pieces>0 ? nv(it.costPerUnit)/pieces : 0;
      map.set(key,{ name:cleanName(name), sellPrice:nv(it.pricePerPiece), costPrice:Math.round(costPiece), _date:bdate });
    });
  });
  // eslint-disable-next-line no-unused-vars
  return [...map.values()].map(({_date,...p})=>p).sort((a,b)=>a.name.localeCompare(b.name));
}

// Live stock levels: pieces bought (from stock batches) minus pieces sold (in daily sales).
// "low" = less than one full carton (piecesPerUnit) left; "out" = nothing left.
export function stockLevels(batches, dailies){
  const m=new Map();
  const get=name=>{ const key=normKey(name); let e=m.get(key); if(!e){ e={name, bought:0, sold:0, perUnit:0, _date:""}; m.set(key,e); } return e; };
  (batches||[]).forEach(b=>{ const bdate=String(b.date||"");
    (b.items||[]).forEach(it=>{ const name=(it.name||"").trim(); if(!name) return; const e=get(name);
      e.bought += nv(it.unitsBought)*nv(it.piecesPerUnit);
      if(bdate>=e._date){ e.perUnit=nv(it.piecesPerUnit); e._date=bdate; e.name=name; }
    });
  });
  (dailies||[]).forEach(d=>(d.items||[]).forEach(it=>{ const name=(it.name||"").trim(); if(!name) return; get(name).sold += nv(it.qtySold); }));
  const rows=[...m.values()].map(e=>{ const remaining=e.bought-e.sold;
    const status = remaining<=0 ? "out" : (e.perUnit>0 && remaining<e.perUnit) ? "low" : "ok";
    return { name:cleanName(e.name), bought:e.bought, sold:e.sold, remaining, perUnit:e.perUnit, status };
  });
  const rank={out:0,low:1,ok:2};
  return rows.sort((a,b)=> rank[a.status]-rank[b.status] || a.remaining-b.remaining || a.name.localeCompare(b.name));
}

// ── Credit book: roll the flat entry list up into one record per customer
export const creditSigned = (e) => (e.kind==="payment" ? -1 : 1) * nv(e.amount);  // +taken, -paid
export function customersFromEntries(entries){
  const map=new Map();
  (entries||[]).forEach(e=>{
    const name=(e.customer||"").trim(); if(!name) return;
    const key=normKey(name);
    const c=map.get(key)||{name:cleanName(name), phone:"", taken:0, paid:0, outstanding:0, lastDate:"", count:0};
    if(e.kind==="payment") c.paid+=nv(e.amount); else c.taken+=nv(e.amount);
    c.outstanding=c.taken-c.paid; c.count++;
    if(e.phone && (!c.phone || String(e.date||"")>=String(c.phoneDate||""))){ c.phone=e.phone; c.phoneDate=e.date||""; }
    if(String(e.date||"")>String(c.lastDate||"")) c.lastDate=e.date||"";
    map.set(key,c);
  });
  return [...map.values()].sort((a,b)=>b.outstanding-a.outstanding || a.name.localeCompare(b.name));
}
export const creditTotals = (entries) => {
  const custs=customersFromEntries(entries);
  return {
    given: custs.reduce((s,c)=>s+c.taken,0),
    repaid: custs.reduce((s,c)=>s+c.paid,0),
    outstanding: custs.reduce((s,c)=>s+Math.max(0,c.outstanding),0),
    owing: custs.filter(c=>c.outstanding>0.0001).length,
  };
};
export const isOwing = c => c.outstanding>0.0001;

/** One customer's entries, oldest first, with their latest phone number. */
export function customerLedger(entries, name){
  const mine=(entries||[]).filter(e=>normKey(e.customer)===normKey(name))
    .slice().sort((a,b)=> String(a.date||"").localeCompare(String(b.date||"")) || String(a.created_at||"").localeCompare(String(b.created_at||"")));
  const phone=mine.map(e=>e.phone).filter(Boolean).pop()||"";
  let bal=0; const rows=mine.map(e=>{ bal+=creditSigned(e); return {e, bal}; });
  return { rows, phone, balance: bal };
}
