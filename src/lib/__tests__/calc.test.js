import { describe, expect, it } from "vitest";
import {
  batchCalc, batchTotals, creditByDay, creditTotals, customerLedger, customersFromEntries,
  dailyCalc, dailySeries, itemLeaders, productsFromBatches, stockLevels, sumDays,
} from "../calc.js";

const batches = [
  { id: "b2", name: "Week 2", date: "2026-06-09", capital: 500000, expenses: 20000, items: [
    { name: "Tusker", unitsBought: 10, costPerUnit: 24000, piecesPerUnit: 24, pricePerPiece: 1500 },
    { name: "Water", unitsBought: 5, costPerUnit: 6000, piecesPerUnit: 12, pricePerPiece: 700 },
  ] },
  { id: "b1", name: "Week 1", date: "2026-06-01", capital: 0, expenses: 0, items: [
    { name: "tusker ", unitsBought: 2, costPerUnit: 22000, piecesPerUnit: 24, pricePerPiece: 1400 },
  ] },
];
const dailies = [
  { id: "d2", date: "2026-06-10", expenses: 5000, items: [{ name: "Tusker", qtySold: 30, sellPrice: 1500, costPrice: 1000 }, { name: "Water", qtySold: 50, sellPrice: 700, costPrice: 500 }] },
  { id: "d1", date: "2026-06-09", expenses: 0, items: [{ name: "South  Beer", qtySold: 4, sellPrice: 2000, costPrice: 1200 }] },
];
const credits = [
  { id: "c1", customer: "John Deng", date: "2026-06-09", kind: "credit", amount: 6000, phone: "0911" },
  { id: "c2", customer: "john  deng", date: "2026-06-10", kind: "payment", amount: 2500 },
  { id: "c3", customer: "Mary", date: "2026-06-10", kind: "credit", amount: 3000, daily_id: "d2" },
  { id: "c4", customer: "Ali", date: "2026-06-08", kind: "credit", amount: 1000 },
  { id: "c5", customer: "Ali", date: "2026-06-09", kind: "payment", amount: 1000 },
];

describe("stock batches", () => {
  it("works out spend, expected sales and take-home", () => {
    const t = batchCalc(batches[0]);
    expect(t.spent).toBe(270000);
    expect(t.sales).toBe(10 * 24 * 1500 + 5 * 12 * 700);
    expect(t.takeHome).toBe(t.sales - t.spent - 20000);
    expect(t.remaining).toBe(500000 - 270000 - 20000);
  });
  it("totals all batches with a margin", () => {
    const g = batchTotals(batches);
    expect(g.spent).toBe(270000 + 44000);
    expect(g.margin).toBeCloseTo(g.profit / g.sales);
    expect(batchTotals([]).margin).toBe(0);
  });
  it("keeps prices from the newest batch and merges names case/space-insensitively", () => {
    const p = productsFromBatches(batches);
    expect(p).toEqual([{ name: "Tusker", sellPrice: 1500, costPrice: 1000 }, { name: "Water", sellPrice: 700, costPrice: 500 }]);
  });
});

describe("daily sales", () => {
  it("computes revenue, cost and take-home", () => {
    const t = dailyCalc(dailies[0]);
    expect(t.revenue).toBe(45000 + 35000);
    expect(t.takeHome).toBe(80000 - 55000 - 5000);
  });
  it("splits sales into cash and credit per day", () => {
    const m = creditByDay(credits);
    expect(m.get("d2")).toBe(3000);
    const s = sumDays(dailies, m);
    expect(s.credit).toBe(3000);
    expect(s.cash).toBe(s.revenue - 3000);
    expect(dailySeries(dailies, m).map(d => d.date)).toEqual(["2026-06-09", "2026-06-10"]);
  });
  it("ranks items by money in", () => {
    expect(itemLeaders(dailies).map(i => i.name)).toEqual(["Tusker", "Water", "South Beer"]);
  });
});

describe("stock levels", () => {
  it("subtracts pieces sold from pieces bought and flags low stock", () => {
    const rows = stockLevels(batches, dailies);
    const tusker = rows.find(r => r.name === "Tusker");
    expect(tusker.bought).toBe(12 * 24);
    expect(tusker.remaining).toBe(12 * 24 - 30);
    expect(rows.find(r => r.name === "South Beer").status).toBe("out");
    expect(rows[0].status).toBe("out");
  });
});

describe("credit book", () => {
  it("rolls entries up per customer", () => {
    const c = customersFromEntries(credits);
    const john = c.find(x => x.name === "John Deng");
    expect(john).toMatchObject({ taken: 6000, paid: 2500, outstanding: 3500, count: 2, phone: "0911" });
    expect(c[0].name).toBe("John Deng");
  });
  it("totals what is owed", () => {
    expect(creditTotals(credits)).toEqual({ given: 10000, repaid: 3500, outstanding: 6500, owing: 2 });
  });
  it("builds a ledger with a running balance", () => {
    const { rows, balance, phone } = customerLedger(credits, "JOHN DENG");
    expect(rows.map(r => r.bal)).toEqual([6000, 3500]);
    expect(balance).toBe(3500);
    expect(phone).toBe("0911");
  });
});
