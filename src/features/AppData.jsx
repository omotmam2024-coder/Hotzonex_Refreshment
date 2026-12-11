import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { stockDb, dailyDb, creditDb } from "../lib/db.js";
import { productsFromBatches, customersFromEntries, stockLevels } from "../lib/calc.js";
import { normKey, fmt } from "../lib/format.js";
import { useTable } from "../hooks/useTable.js";
import { useToast } from "../hooks/useToast.jsx";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

/**
 * Everything the screens share: the signed-in user, the three tables, derived lookups,
 * navigation and the app-level dialogs (customer ledger, edit customer, delete, print).
 */
export function AppDataProvider({ user, onLogout, children }) {
  const flash = useToast();
  const onError = useCallback(m => flash(m, "error"), [flash]);
  const stock = useTable(stockDb, onError);
  const daily = useTable(dailyDb, onError);
  const credit = useTable(creditDb, onError);

  // route: { view, ...params }  — views: home daily dailyEntry credit creditEntry levels stock stockEntry reports
  const [route, setRoute] = useState({ view: "home" });
  const go = useCallback((view, params = {}) => { setRoute({ view, ...params }); window.scrollTo(0, 0); }, []);
  const [dialog, setDialog] = useState(null);   // {type:'customer'|'editCustomer'|'delete', ...}
  const [report, setReport] = useState(null);   // {type:'batch'|'summary'|'daily'|'debtors'|'statement', ...}

  const products = useMemo(() => productsFromBatches(stock.rows), [stock.rows]);
  const customers = useMemo(() => customersFromEntries(credit.rows), [credit.rows]);
  const levels = useMemo(() => stockLevels(stock.rows, daily.rows), [stock.rows, daily.rows]);
  const levelByName = useMemo(() => new Map(levels.map(r => [normKey(r.name), r])), [levels]);

  const entryIdsFor = useCallback(name => (credit.rows || []).filter(e => normKey(e.customer) === normKey(name)).map(e => e.id), [credit.rows]);

  /** Rename a customer / change phone across all their entries. */
  async function saveCustomer(oldName, newName, newPhone) {
    const ids = entryIdsFor(oldName); const phone = newPhone || null;
    await Promise.all(ids.map(id => creditDb.patch(id, { customer: newName, phone })));
    credit.patchLocal(ids, { customer: newName, phone });
    setDialog(d => (d?.reopen && normKey(d.reopen) === normKey(oldName) ? { type: "customer", name: newName } : null));
    flash("Customer updated");
  }

  /** Delete whatever is in the confirm dialog. */
  async function confirmDelete({ kind, row, reopen }) {
    setDialog(reopen && kind !== "customer" ? { type: "customer", name: reopen } : null);
    try {
      if (kind === "daily") {
        const linked = (credit.rows || []).filter(e => e.daily_id === row.id).map(e => e.id);  // credit lines that came from this day
        await dailyDb.remove(row.id);
        await Promise.all(linked.map(id => creditDb.remove(id)));
        daily.removeIds([row.id]); credit.removeIds(linked);
        flash("Day deleted");
      } else if (kind === "credit") {
        await creditDb.remove(row.id); credit.removeIds([row.id]); flash("Entry deleted");
      } else if (kind === "customer") {
        const ids = entryIdsFor(row.name);
        await Promise.all(ids.map(id => creditDb.remove(id)));
        credit.removeIds(ids); flash("Customer deleted");
      } else {
        await stockDb.remove(row.id); stock.removeIds([row.id]); flash("Stock deleted");
      }
    } catch (e) { console.error(e); flash("Could not delete. Check your connection and try again.", "error"); }
  }

  const value = {
    user, onLogout, flash,
    batches: stock.rows, dailies: daily.rows, credits: credit.rows,
    stockTable: stock, dailyTable: daily, creditTable: credit,
    loading: stock.rows === null || daily.rows === null || credit.rows === null,
    products, customers, levels, levelByName,
    productOptions: useMemo(() => products.map(p => ({ name: p.name, meta: p.sellPrice ? fmt(p.sellPrice) : undefined })), [products]),
    customerOptions: useMemo(() => customers.map(c => ({ name: c.name, meta: c.outstanding > 0.0001 ? `owes ${fmt(c.outstanding)}` : undefined })), [customers]),
    route, go,
    dialog, setDialog,
    openCustomer: name => setDialog({ type: "customer", name }),
    editCustomer: (customer, reopen) => setDialog({ type: "editCustomer", customer, reopen }),
    askDelete: (kind, row, reopen) => setDialog({ type: "delete", kind, row, reopen }),
    report, print: setReport,
    saveCustomer, confirmDelete,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
