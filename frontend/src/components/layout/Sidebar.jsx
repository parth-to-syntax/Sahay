import { NavLink, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  CalendarClock,
  MessageSquareText,
  Blocks,
  FileBarChart2,
  Settings,
  CreditCard,
  HelpCircle,
  Building2,
  X,
  ChevronsUpDown,
} from "lucide-react";
import { useSaas } from "../../context/SaasContext";
import { EmployeeAvatar } from "../ui/EmployeeAvatar";

const NAV_GROUPS = [
  {
    label: "Workspace",
    items: [
      { name: "Overview", to: "/dashboard", icon: LayoutDashboard },
      { name: "Employees", to: "/employees", icon: Users },
      { name: "AI Insights", to: "/ai-insights", icon: Sparkles },
      { name: "Meetings", to: "/meeting-summary", icon: CalendarClock },
      { name: "AI Copilot", to: "/chatbot", icon: MessageSquareText },
    ],
  },
  {
    label: "Organization",
    items: [
      { name: "Integrations", to: "/integrations", icon: Blocks },
      { name: "Reports", to: "/reports", icon: FileBarChart2 },
      { name: "Billing", to: "/billing", icon: CreditCard },
      { name: "Settings", to: "/settings", icon: Settings, exact: true },
    ],
  },
];

export function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, activeOrg, organizations, switchOrganization } = useSaas();

  const content = (
    <div className="flex flex-col h-full bg-[var(--sahay-surface)] border-r border-[var(--sahay-border)] w-[240px]">
      {/* Brand */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--sahay-border)] shrink-0">
        <Link to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)] flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            S
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-bold tracking-tight text-[var(--sahay-heading)] leading-none">
              SAHAY
            </div>
            <div className="text-[10.5px] text-[var(--sahay-muted)] mt-0.5 truncate">
              Workforce Intelligence
            </div>
          </div>
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-md text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Organization Switcher */}
      <div className="px-3 pt-3 pb-2">
        <label className="sr-only" htmlFor="org-switcher-select">
          Switch organization
        </label>
        <div className="relative flex items-center">
          <Building2 className="w-3.5 h-3.5 text-[var(--sahay-muted)] absolute left-2.5 pointer-events-none" />
          <select
            id="org-switcher-select"
            value={activeOrg?.orgId || "demo"}
            onChange={(e) => switchOrganization(e.target.value)}
            className="sahay-input w-full pl-8 pr-7 py-1.5 text-[12px] font-medium appearance-none cursor-pointer truncate"
          >
            {organizations.map((org) => (
              <option key={org.orgId} value={org.orgId}>
                {org.name} {org.isDemo ? "(Demo)" : ""}
              </option>
            ))}
          </select>
          <ChevronsUpDown className="w-3.5 h-3.5 text-[var(--sahay-muted)] absolute right-2 pointer-events-none" />
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-5" aria-label="Primary sidebar">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={Boolean(item.exact)}
                      onClick={onCloseMobile}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                          isActive
                            ? "bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] font-semibold"
                            : "text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)] hover:text-[var(--sahay-heading)] font-medium"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.name}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Footer Links & User */}
      <div className="p-3 border-t border-[var(--sahay-border)] space-y-1 shrink-0">
        <NavLink
          to="/help"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors ${
              isActive
                ? "bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] font-semibold"
                : "text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)] hover:text-[var(--sahay-heading)]"
            }`
          }
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          Help &amp; Docs
        </NavLink>

        <Link
          to="/profile"
          onClick={onCloseMobile}
          className="mt-2 flex items-center gap-2.5 p-2 rounded-lg hover:bg-[var(--sahay-surface-secondary)] transition-colors border border-transparent hover:border-[var(--sahay-border)]"
        >
          <EmployeeAvatar name={user?.name || "HR"} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold text-[var(--sahay-heading)] truncate">
              {user?.name || "HR Leader"}
            </div>
            <div className="text-[11px] text-[var(--sahay-muted)] truncate">
              {user?.role || "Admin"}
            </div>
          </div>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[240px]">
        {content}
      </aside>

      {/* Mobile/Tablet overlay drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
