import { useState } from "react";
import { session } from "./lib/auth.js";
import { AppDataProvider, useApp } from "./features/AppData.jsx";
import { AppShell } from "./layout/AppShell.jsx";
import { LoginScreen } from "./features/auth/LoginScreen.jsx";
import { Overview } from "./features/overview/Overview.jsx";
import { DailySales } from "./features/sales/DailySales.jsx";
import { DailyEntry } from "./features/sales/DailyEntry.jsx";
import { CreditBook } from "./features/credit/CreditBook.jsx";
import { CreditEntry } from "./features/credit/CreditEntry.jsx";
import { CustomerLedger, DeleteDialog, EditCustomer } from "./features/credit/CustomerDialogs.jsx";
import { StockLevels } from "./features/stock/StockLevels.jsx";
import { StockDashboard } from "./features/stock/StockDashboard.jsx";
import { StockEntry } from "./features/stock/StockEntry.jsx";
import { ReportsView } from "./features/reports/ReportsView.jsx";
import { ActiveReport } from "./features/reports/Reports.jsx";
import { PrintFrame } from "./features/reports/Print.jsx";
import { ErrorBoundary, Guard, Loading, NoAccess } from "./components/ui/Feedback.jsx";

function Screen() {
  const { route, loading } = useApp();
  if (loading) return <Loading />;
  switch (route.view) {
    case "daily": return <DailySales />;
    case "dailyEntry": return <Guard fallback={<NoAccess what="record sales" />}><DailyEntry key={route.day?.id || "new"} day={route.day} /></Guard>;
    case "credit": return <CreditBook />;
    case "creditEntry": return <Guard fallback={<NoAccess what="record credit or payments" />}><CreditEntry key={route.entry?.id || route.preset?.kind || "new"} entry={route.entry} preset={route.preset} /></Guard>;
    case "levels": return <StockLevels />;
    case "stock": return <StockDashboard />;
    case "stockEntry": return <Guard fallback={<NoAccess what="add stock" />}><StockEntry key={route.batch?.id || "new"} batch={route.batch} /></Guard>;
    case "reports": return <ReportsView />;
    default: return <Overview />;
  }
}

/** Each screen gets a fresh error boundary, so one broken page doesn't stick after navigating. */
function RoutedScreen() {
  const { route } = useApp();
  return <ErrorBoundary key={route.view}><Screen /></ErrorBoundary>;
}

function Dialogs() {
  const { dialog, report, print } = useApp();
  return (
    <>
      {dialog?.type === "customer" && <CustomerLedger name={dialog.name} />}
      {dialog?.type === "editCustomer" && <EditCustomer customer={dialog.customer} />}
      {dialog?.type === "delete" && <DeleteDialog {...dialog} />}
      {report && <PrintFrame onClose={() => print(null)}><ActiveReport /></PrintFrame>}
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(session.load);
  if (!user) return <LoginScreen onLogin={setUser} />;
  return (
    <AppDataProvider user={user} onLogout={() => { session.clear(); setUser(null); }}>
      <AppShell>
        <RoutedScreen />
      </AppShell>
      <Dialogs />
    </AppDataProvider>
  );
}
