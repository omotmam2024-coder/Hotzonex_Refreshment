import { useApp } from "../features/AppData.jsx";
import { useTheme } from "../hooks/useTheme.jsx";
import { canDo, roleOf } from "../lib/auth.js";
import { isOwing } from "../lib/calc.js";
import { Logo, Mark } from "../components/brand/Logo.jsx";
import { Icon } from "../components/ui/Icon.jsx";
import { Button, IconButton } from "../components/ui/Button.jsx";
import { SegTabs } from "../components/ui/Badge.jsx";

const NAV = [
  { group: null, items: [{ id: "home", label: "Overview", icon: "home" }] },
  { group: "Sell", items: [{ id: "daily", label: "Daily sales", icon: "cash" }, { id: "credit", label: "Credit book", icon: "people", count: "owing" }] },
  { group: "Stock", items: [{ id: "levels", label: "Stock levels", icon: "box", count: "low" }, { id: "stock", label: "Stock & profit", icon: "chart" }] },
  { group: null, items: [{ id: "reports", label: "Reports", icon: "print" }] },
];
const TABS = [["home", "Overview", "home"], ["daily", "Sales", "cash"], ["credit", "Credit", "people"], ["levels", "Stock", "box"], ["reports", "Reports", "print"]];
const PARENT = { dailyEntry: "daily", creditEntry: "credit", stockEntry: "stock" };

function titleOf(r) {
  switch (r.view) {
    case "dailyEntry": return r.day ? "Edit day" : "Record day";
    case "creditEntry": return r.entry ? "Edit entry" : r.preset?.kind === "payment" ? "Record payment" : "Give credit";
    case "stockEntry": return r.batch ? "Edit stock" : "Add stock";
    default: return { home: "Overview", daily: "Daily sales", credit: "Credit book", levels: "Stock levels", stock: "Stock & profit", reports: "Reports" }[r.view];
  }
}

/** The quick actions in the top bar for the current section. */
function QuickActions({ view }) {
  const { go, user } = useApp();
  if (!canDo(user, "canEdit")) return null;
  const recordDay = <Button key="d" variant="primary" icon="add" onClick={() => go("dailyEntry")}>Record day</Button>;
  const giveCredit = <Button key="c" variant={view === "home" ? undefined : "primary"} icon="add" className={view === "home" ? "hide-mobile" : ""} onClick={() => go("creditEntry")}>Give credit</Button>;
  const addStock = <Button key="s" variant="primary" icon="add" onClick={() => go("stockEntry")}>Add stock</Button>;
  return { home: [giveCredit, recordDay], daily: [recordDay], credit: [giveCredit], levels: [addStock], stock: [addStock] }[view] || null;
}

export function AppShell({ children }) {
  const { route, go, user, onLogout, customers, levels } = useApp();
  const { theme, toggle } = useTheme();
  const role = roleOf(user);
  const current = PARENT[route.view] || route.view;
  const counts = { owing: customers.filter(isOwing).length, low: levels.filter(r => r.status !== "ok").length };
  const themeBtn = <IconButton icon={theme === "dark" ? "sun" : "moon"} label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={toggle} />;

  return (
    <div className="shell">
      <aside className="sidebar">
       <div className="sidebar__inner">
        <div className="sidebar__brand"><Logo /></div>
        <nav className="nav" aria-label="Main">
          {NAV.map((g, i) => (
            <div key={i} className="nav__group">
              {g.group && <div className="nav__label">{g.group}</div>}
              {g.items.map(it => (
                <button key={it.id} type="button" className="nav__item" aria-current={current === it.id ? "page" : undefined} onClick={() => go(it.id)}>
                  <Icon name={it.icon} size={18} /> {it.label}
                  {it.count && counts[it.count] > 0 && <span className="nav__count">{counts[it.count]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="user-chip">
          <span className="avatar" data-tone={role.tone}>{(user.name || "?").charAt(0).toUpperCase()}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="user-chip__name">{user.name}</div>
            <div className="user-chip__role">{role.label}</div>
          </div>
          <IconButton icon="logout" label="Sign out" onClick={onLogout} />
        </div>
       </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <span className="only-mobile"><Mark size={30} /></span>
          <h1 className="topbar__title">{titleOf(route)}</h1>
          <div className="topbar__actions">
            <QuickActions view={route.view} />
            {themeBtn}
            <span className="only-mobile"><IconButton icon="logout" label="Sign out" onClick={onLogout} /></span>
          </div>
        </header>
        <main className="content">
          {(route.view === "levels" || route.view === "stock") && (
            <div className="only-mobile" style={{ marginBottom: 16 }}>
              <SegTabs label="Stock view" value={route.view} onChange={go} tabs={[{ id: "levels", label: "Stock levels" }, { id: "stock", label: "Stock & profit" }]} />
            </div>
          )}
          {children}
        </main>
      </div>

      <nav className="tabbar" aria-label="Main">
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" className="tabbar__item" onClick={() => go(id)}
            aria-current={current === id || (id === "levels" && current === "stock") ? "page" : undefined}>
            <Icon name={icon} size={21} />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
