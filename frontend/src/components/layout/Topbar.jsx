import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  CreditCard,
  AlertTriangle,
  X,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useSaas } from "../../context/SaasContext";
import { listEmployees } from "../../lib/api";
import { Breadcrumbs } from "../ui/Breadcrumbs";
import { EmployeeAvatar } from "../ui/EmployeeAvatar";

const ROUTE_TITLES = {
  "/dashboard": "Workforce Overview",
  "/employees": "Employees",
  "/ai-insights": "AI Insights",
  "/retention": "Retention Intelligence",
  "/meeting-summary": "Meeting Intelligence",
  "/chatbot": "AI HR Copilot",
  "/integrations": "Integrations",
  "/data-sources": "Data Sources",
  "/reports": "Reports",
  "/settings": "Organization Settings",
  "/settings/team": "Team & Permissions",
  "/billing": "Billing & Subscription",
  "/profile": "Account Profile",
  "/help": "Help & Support",
  "/docs": "Documentation",
};

const QUICK_ROUTES = [
  { label: "Workforce Overview", to: "/dashboard", group: "Workspace" },
  { label: "Employees", to: "/employees", group: "Workspace" },
  { label: "AI Insights", to: "/ai-insights", group: "Workspace" },
  { label: "Meetings", to: "/meeting-summary", group: "Workspace" },
  { label: "AI Copilot", to: "/chatbot", group: "Workspace" },
  { label: "Integrations & Pipeline Health", to: "/integrations", group: "Organization" },
  { label: "Reports", to: "/reports", group: "Organization" },
  { label: "Billing", to: "/billing", group: "Organization" },
  { label: "Settings & Team", to: "/settings", group: "Organization" },
];

export function Topbar({ onOpenMobileNav }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, dateRange, setDateRange, logoutUser } = useSaas();

  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [employees, setEmployees] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const accountRef = useRef(null);
  const searchDialogRef = useRef(null);

  // Build breadcrumbs
  const breadcrumbs = useMemo(() => {
    const path = location.pathname;
    if (path.startsWith("/employees/") && path !== "/employees") {
      const email = decodeURIComponent(path.replace("/employees/", ""));
      return [
        { label: "Workspace", to: "/dashboard" },
        { label: "Employees", to: "/employees" },
        { label: email },
      ];
    }
    return [
      { label: "Workspace", to: "/dashboard" },
      { label: ROUTE_TITLES[path] || "Overview" },
    ];
  }, [location.pathname]);

  // Load alerts & search index lazily
  useEffect(() => {
    let active = true;
    listEmployees()
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setEmployees(rows);
        const flagged = rows.filter((r) =>
          ["critical", "high"].includes(String(r?.risk || "").toLowerCase())
        );
        setUnreadCount(flagged.length);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, []);

  // Keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Control native search <dialog>
  useEffect(() => {
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    if (searchOpen && !dialog.open) dialog.showModal();
    else if (!searchOpen && dialog.open) dialog.close();
  }, [searchOpen]);

  // Outside click for popovers
  useEffect(() => {
    function onDown(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const flaggedEmployees = useMemo(
    () =>
      employees
        .filter((r) => ["critical", "high", "medium"].includes(String(r?.risk || "").toLowerCase()))
        .slice(0, 6),
    [employees]
  );

  const searchResults = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const matchedRoutes = QUICK_ROUTES.filter((r) => !q || r.label.toLowerCase().includes(q)).slice(0, 5);
    const matchedEmps = employees
      .filter(
        (e) =>
          !q ||
          String(e?.name || "").toLowerCase().includes(q) ||
          String(e?.dept || "").toLowerCase().includes(q) ||
          String(e?.email || "").toLowerCase().includes(q)
      )
      .slice(0, 5);
    return { matchedRoutes, matchedEmps };
  }, [searchTerm, employees]);

  return (
    <>
      <header className="sticky top-0 z-20 h-14 bg-[var(--sahay-surface)]/95 backdrop-blur-md border-b border-[var(--sahay-border)] px-4 sm:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)]"
          >
            <Menu className="w-4 h-4" />
          </button>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Global Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/60 text-[12.5px] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)] hover:border-[var(--sahay-primary)]/40 transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search employees, pages...</span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--sahay-surface)] border border-[var(--sahay-border)] font-mono">
              ⌘K
            </kbd>
          </button>

          {/* Date Range */}
          <label className="sr-only" htmlFor="topbar-date-range">
            Timeframe
          </label>
          <select
            id="topbar-date-range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="hidden md:block sahay-input px-2.5 py-1.5 text-[12px] font-medium cursor-pointer"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
            className="p-2 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)] transition-colors"
          >
            {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notification Center */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setAccountOpen(false);
                setUnreadCount(0);
              }}
              aria-label="Open notification center"
              className="relative p-2 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--sahay-warning)]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 sahay-card shadow-xl overflow-hidden z-40">
                <div className="px-4 py-2.5 border-b border-[var(--sahay-border)] flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-[var(--sahay-heading)]">
                    Priority Workforce Signals
                  </span>
                  <Link
                    to="/ai-insights"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11.5px] text-[var(--sahay-primary)] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[var(--sahay-border)]">
                  {flaggedEmployees.length === 0 ? (
                    <div className="p-4 text-[12.5px] text-[var(--sahay-muted)]">
                      No elevated workforce signals right now.
                    </div>
                  ) : (
                    flaggedEmployees.map((emp) => (
                      <button
                        key={emp.id || emp.email}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (emp.email) navigate(`/employees/${encodeURIComponent(emp.email)}`);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-[var(--sahay-surface-secondary)] flex items-start gap-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-[var(--sahay-warning)] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium text-[var(--sahay-heading)] truncate">
                            {emp.name} · {emp.risk} signal
                          </p>
                          <p className="text-[11.5px] text-[var(--sahay-muted)] truncate">
                            {emp.dept} — Review recommended
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Help */}
          <Link
            to="/docs"
            aria-label="Documentation"
            className="hidden sm:inline-flex p-2 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)] transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </Link>

          {/* Account Menu */}
          <div className="relative" ref={accountRef}>
            <button
              type="button"
              onClick={() => {
                setAccountOpen((prev) => !prev);
                setNotifOpen(false);
              }}
              aria-label="Open account menu"
              className="flex items-center gap-2 rounded-lg p-1 hover:bg-[var(--sahay-surface-secondary)] transition-colors"
            >
              <EmployeeAvatar name={user?.name || "HR"} size="sm" />
            </button>

            {accountOpen && (
              <div className="absolute right-0 mt-2 w-52 sahay-card shadow-xl py-1.5 z-40">
                <div className="px-3.5 py-2 border-b border-[var(--sahay-border)]">
                  <p className="text-[12.5px] font-semibold text-[var(--sahay-heading)] truncate">
                    {user?.name || "HR Leader"}
                  </p>
                  <p className="text-[11px] text-[var(--sahay-muted)] truncate">{user?.email}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-[12.5px] text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)]"
                >
                  <User className="w-3.5 h-3.5" /> Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-[12.5px] text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)]"
                >
                  <Settings className="w-3.5 h-3.5" /> Organization Settings
                </Link>
                <Link
                  to="/billing"
                  onClick={() => setAccountOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-[12.5px] text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)]"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Billing &amp; Plan
                </Link>
                <div className="border-t border-[var(--sahay-border)] mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      logoutUser();
                      navigate("/login");
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-[12.5px] text-[var(--sahay-danger)] hover:bg-[var(--sahay-danger-bg)]/50"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Command-K Quick Search Dialog */}
      <dialog
        ref={searchDialogRef}
        aria-label="Quick search"
        closedby="any"
        onClose={() => setSearchOpen(false)}
        onClick={(e) => {
          if (e.target === searchDialogRef.current) setSearchOpen(false);
        }}
        className="m-auto w-[min(480px,calc(100vw-2rem))] p-0"
      >
        <div className="sahay-card shadow-2xl overflow-hidden">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--sahay-border)]">
            <Search className="w-4 h-4 text-[var(--sahay-muted)]" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Jump to employee, department, or page..."
              className="flex-1 bg-transparent text-[13.5px] text-[var(--sahay-heading)] placeholder:text-[var(--sahay-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-1 rounded text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto p-2 space-y-3">
            {searchResults.matchedEmps.length > 0 && (
              <div>
                <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
                  Employees
                </p>
                {searchResults.matchedEmps.map((emp) => (
                  <button
                    key={emp.id || emp.email}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchTerm("");
                      if (emp.email) navigate(`/employees/${encodeURIComponent(emp.email)}`);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--sahay-surface-secondary)] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <EmployeeAvatar name={emp.name} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--sahay-heading)] truncate">
                          {emp.name}
                        </div>
                        <div className="text-[11px] text-[var(--sahay-muted)] truncate">
                          {emp.role} · {emp.dept}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-[var(--sahay-muted)]">{emp.risk}</span>
                  </button>
                ))}
              </div>
            )}

            <div>
              <p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
                Navigation
              </p>
              {searchResults.matchedRoutes.map((route) => (
                <button
                  key={route.to}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchTerm("");
                    navigate(route.to);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--sahay-surface-secondary)] flex items-center justify-between text-[13px] text-[var(--sahay-heading)]"
                >
                  <span>{route.label}</span>
                  <span className="text-[11px] text-[var(--sahay-muted)]">{route.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
