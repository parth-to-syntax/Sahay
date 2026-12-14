import { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion as Motion } from "motion/react";
import { ThemeProvider } from "./context/ThemeContext";
import { SaasProvider } from "./context/SaasContext";
import { AppShell } from "./components/layout/AppShell";
import { ToastNotification } from "./components/ui/ToastNotification";
import { LandingPage } from "./pages/LandingPage";
import { PricingPage } from "./pages/PricingPage";
import { FeaturesPage } from "./pages/FeaturesPage";
import { SecurityPage } from "./pages/SecurityPage";
import { AboutPage } from "./pages/AboutPage";
import { Login } from "./pages/Login";
import { SignupPage } from "./pages/SignupPage";

const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Employees = lazy(() => import("./pages/Employees").then((m) => ({ default: m.Employees })));
const EmployeeProfile = lazy(() =>
  import("./pages/EmployeeProfile").then((m) => ({ default: m.EmployeeProfile }))
);
const AiInsights = lazy(() => import("./pages/AiInsights").then((m) => ({ default: m.AiInsights })));
const RetentionIntelligence = lazy(() =>
  import("./pages/RetentionIntelligence").then((m) => ({ default: m.RetentionIntelligence }))
);
const MeetingSummary = lazy(() =>
  import("./pages/MeetingSummary").then((m) => ({ default: m.MeetingSummary }))
);
const Chatbot = lazy(() => import("./pages/Chatbot").then((m) => ({ default: m.Chatbot })));
const IntegrationsPage = lazy(() =>
  import("./pages/IntegrationsPage").then((m) => ({ default: m.IntegrationsPage }))
);
const DataSourcesPage = lazy(() =>
  import("./pages/DataSourcesPage").then((m) => ({ default: m.DataSourcesPage }))
);
const ReportsPage = lazy(() => import("./pages/ReportsPage").then((m) => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage }))
);
const BillingPage = lazy(() => import("./pages/BillingPage").then((m) => ({ default: m.BillingPage })));
const Profile = lazy(() => import("./pages/Profile").then((m) => ({ default: m.Profile })));
const HelpDocsPage = lazy(() =>
  import("./pages/HelpDocsPage").then((m) => ({ default: m.HelpDocsPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="p-8 text-[13px] text-[var(--sahay-muted)]" role="status">
      Loading workspace module...
    </div>
  );
}

function RouteTransition({ children }) {
  return (
    <Motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
    >
      {children}
    </Motion.div>
  );
}

function AppPage({ children }) {
  return (
    <AppShell>
      <RouteTransition>
        <Suspense fallback={<RouteLoadingFallback />}>{children}</Suspense>
      </RouteTransition>
    </AppShell>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        {/* Public Commercial Website */}
        <Route path="/" element={<RouteTransition><LandingPage /></RouteTransition>} />
        <Route path="/pricing" element={<RouteTransition><PricingPage /></RouteTransition>} />
        <Route path="/features" element={<RouteTransition><FeaturesPage /></RouteTransition>} />
        <Route path="/security" element={<RouteTransition><SecurityPage /></RouteTransition>} />
        <Route path="/about" element={<RouteTransition><AboutPage /></RouteTransition>} />
        <Route path="/login" element={<RouteTransition><Login /></RouteTransition>} />
        <Route path="/signup" element={<RouteTransition><SignupPage /></RouteTransition>} />

        {/* Authenticated SaaS Workspace */}
        <Route path="/dashboard" element={<AppPage><Dashboard /></AppPage>} />
        <Route path="/employees" element={<AppPage><Employees /></AppPage>} />
        <Route path="/employees/:id" element={<AppPage><EmployeeProfile /></AppPage>} />
        <Route path="/ai-insights" element={<AppPage><AiInsights /></AppPage>} />
        <Route path="/retention" element={<AppPage><RetentionIntelligence /></AppPage>} />
        <Route path="/meeting-summary" element={<AppPage><MeetingSummary /></AppPage>} />
        <Route path="/chatbot" element={<AppPage><Chatbot /></AppPage>} />
        <Route path="/integrations" element={<AppPage><IntegrationsPage /></AppPage>} />
        <Route path="/data-sources" element={<AppPage><DataSourcesPage /></AppPage>} />
        <Route path="/reports" element={<AppPage><ReportsPage /></AppPage>} />
        <Route path="/settings" element={<AppPage><SettingsPage /></AppPage>} />
        <Route path="/settings/team" element={<AppPage><SettingsPage /></AppPage>} />
        <Route path="/billing" element={<AppPage><BillingPage /></AppPage>} />
        <Route path="/profile" element={<AppPage><Profile /></AppPage>} />
        <Route path="/help" element={<AppPage><HelpDocsPage mode="help" /></AppPage>} />
        <Route path="/docs" element={<AppPage><HelpDocsPage mode="docs" /></AppPage>} />

        {/* Fallback */}
        <Route path="*" element={<RouteTransition><LandingPage /></RouteTransition>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <SaasProvider>
          <Router>
            <AnimatedRoutes />
            <ToastNotification />
          </Router>
        </SaasProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
