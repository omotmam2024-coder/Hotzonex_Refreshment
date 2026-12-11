import { useState } from "react";
import { useApp } from "../AppData.jsx";
import { canDo } from "../../lib/auth.js";
import { creditTotals, isOwing } from "../../lib/calc.js";
import { fmt, niceDate, plural } from "../../lib/format.js";
import { Stats, Stat } from "../../components/ui/Stat.jsx";
import { DataTable } from "../../components/ui/Table.jsx";
import { DebtBadge, SegTabs } from "../../components/ui/Badge.jsx";
import { RowActions } from "../../components/ui/Button.jsx";
import { EmptyState } from "../../components/ui/Feedback.jsx";

const EMPTY = { all: "customers", open: "customers who owe", settled: "settled customers" };

/** Who owes the business, and how much. */
export function CreditBook() {
  const { credits, customers, user, openCustomer, editCustomer, askDelete } = useApp();
  const [filter, setFilter] = useState("all");
  const edit = canDo(user, "canEdit"), del = canDo(user, "canDelete");

  if (credits.length === 0) return (
    <EmptyState icon="people" title="No customer credit yet">
      When a customer takes drinks on credit, record it here. You'll always know who owes you and how much.
    </EmptyState>
  );

  const tot = creditTotals(credits);
  const owing = customers.filter(isOwing).length;
  const shown = customers.filter(c => filter === "all" || (filter === "open") === isOwing(c));
  const s = shown.reduce((a, c) => { a.taken += c.taken; a.paid += c.paid; a.out += Math.max(0, c.outstanding); return a; }, { taken: 0, paid: 0, out: 0 });

  const columns = [
    { key: "name", label: "Customer", lead: true, foot: plural(shown.length, "customer"), cell: c => <><div className="strong">{c.name}</div><div className="sub only-mobile">{plural(c.count, "entry", "entries")}, last {niceDate(c.lastDate)}</div></> },
    { key: "phone", label: "Phone", className: "hide-mobile", cell: c => <span className="t-muted">{c.phone || "—"}</span> },
    { key: "status", label: "Status", cell: c => <DebtBadge outstanding={c.outstanding} /> },
    { key: "taken", label: "Taken", align: "r", foot: fmt(s.taken), cell: c => fmt(c.taken) },
    { key: "paid", label: "Paid", align: "r", foot: fmt(s.paid), cell: c => fmt(c.paid) },
    { key: "out", label: "Owes", align: "r", foot: <span className={s.out > 0 ? "t-warn" : "t-pos"}>{fmt(s.out)}</span>, cell: c => <strong className={c.outstanding > 0 ? "t-warn" : "t-pos"}>{fmt(Math.max(0, c.outstanding))}</strong> },
    { key: "last", label: "Last entry", className: "hide-mobile", cell: c => <span className="t-muted">{niceDate(c.lastDate)}</span> },
    { key: "act", label: "", className: "actions", cell: c => <RowActions chevron onEdit={edit && (() => editCustomer(c))} onDelete={del && (() => askDelete("customer", c))} /> },
  ];

  return (
    <>
      <Stats>
        <Stat label="Owed to you" value={tot.outstanding} tone={tot.outstanding > 0 ? "warn" : "pos"} />
        <Stat label="Customers who owe" value={tot.owing} unit="people" />
        <Stat label="Credit given" value={tot.given} tone="info" />
        <Stat label="Paid back" value={tot.repaid} tone="pos" />
      </Stats>
      <div className="section">
        <div className="section__head">
          <h2 className="section__title">Customers</h2>
          <SegTabs label="Filter customers" value={filter} onChange={setFilter}
            tabs={[{ id: "all", label: "All", count: customers.length }, { id: "open", label: "Owe money", count: owing }, { id: "settled", label: "Settled", count: customers.length - owing }]} />
        </div>
        {shown.length === 0
          ? <EmptyState inline>No {EMPTY[filter]} to show.</EmptyState>
          : <DataTable columns={columns} rows={shown} rowKey={c => c.name} onRowClick={c => openCustomer(c.name)} foot minWidth={720} />}
      </div>
    </>
  );
}
