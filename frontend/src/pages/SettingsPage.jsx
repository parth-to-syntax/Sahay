import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  Building2,
  CreditCard,
  FileClock,
  Lock,
  Save,
  Shield,
  Users,
} from "lucide-react";
import { useSaas } from "../context/SaasContext";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";

const SECTIONS = [
  { id: "org", label: "Organization Profile", icon: Building2 },
  { id: "team", label: "Team & Permissions", icon: Users },
  { id: "retention", label: "Data Retention & Privacy", icon: Lock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "audit", label: "Audit Log", icon: FileClock },
];

export function SettingsPage() {
  const location = useLocation();
  const {
    activeOrg,
    teamMembers,
    orgSettings,
    updateOrgSettings,
    updateActiveOrg,
    pushToast,
  } = useSaas();

  const [selectedSection, setSelectedSection] = useState("org");
  const section = location.pathname === "/settings/team" ? "team" : selectedSection;
  const setSection = setSelectedSection;
  const [orgNameDraft, setOrgNameDraft] = useState(null);
  const [orgSizeDraft, setOrgSizeDraft] = useState(null);
  const orgName = orgNameDraft ?? activeOrg?.name ?? "";
  const orgSize = orgSizeDraft ?? activeOrg?.size ?? "20-200";

  function saveOrgProfile(e) {
    e.preventDefault();
    updateActiveOrg({ name: orgName.trim() || activeOrg?.name, size: orgSize });
    pushToast({ title: "Organization profile updated", variant: "success" });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Settings"
        subtitle="Manage workspace identity, access roles, retention windows, privacy guardrails, and audit records."
        actions={
          <Link to="/billing" className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2">
            <CreditCard className="w-4 h-4" />
            Billing &amp; Subscription
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 sahay-card p-2 space-y-1">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors text-left ${
                  active
                    ? "bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)]"
                    : "text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-9 sahay-card p-6 space-y-6">
          {section === "org" && (
            <form onSubmit={saveOrgProfile} className="space-y-4 max-w-xl">
              <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Organization Profile</h2>
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--sahay-heading)] mb-1">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgNameDraft(e.target.value)}
                  className="sahay-input w-full px-3.5 py-2"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--sahay-heading)] mb-1">
                  Company Size Band
                </label>
                <select
                  value={orgSize}
                  onChange={(e) => setOrgSizeDraft(e.target.value)}
                  className="sahay-input w-full px-3.5 py-2"
                >
                  <option value="20-50">20–50 employees</option>
                  <option value="20-200">51–200 employees</option>
                  <option value="200-2000">200–2,000 employees</option>
                </select>
              </div>
              <button type="submit" className="sahay-btn-primary inline-flex items-center gap-1.5 px-4 py-2">
                <Save className="w-4 h-4" /> Save Changes
              </button>
            </form>
          )}

          {section === "team" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Team &amp; Roles</h2>
                  <p className="text-[12.5px] text-[var(--sahay-muted)]">
                    Role-based access permissions across People Operations and Executive workspaces.
                  </p>
                </div>
                <StatusBadge variant="neutral">Directory-managed</StatusBadge>
              </div>
              <div className="divide-y divide-[var(--sahay-border)] border border-[var(--sahay-border)] rounded-xl">
                {teamMembers.map((member) => (
                  <div key={member.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                    <div>
                      <div className="font-semibold text-[var(--sahay-heading)]">{member.name}</div>
                      <div className="text-[12px] text-[var(--sahay-muted)]">{member.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge variant="primary">{member.role}</StatusBadge>
                      <StatusBadge variant="neutral">{member.status}</StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "retention" && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Data Retention &amp; Privacy</h2>
              <div>
                <label className="block text-[12.5px] font-medium text-[var(--sahay-heading)] mb-1">
                  Transcript &amp; Telemetry Retention Window
                </label>
                <select
                  value={orgSettings.retentionDays}
                  onChange={(e) => {
                    updateOrgSettings({ retentionDays: Number(e.target.value) });
                    pushToast({ title: "Retention window updated", variant: "success" });
                  }}
                  className="sahay-input w-full px-3.5 py-2"
                >
                  <option value={30}>30 days</option>
                  <option value={90}>90 days (Recommended)</option>
                  <option value={180}>180 days</option>
                  <option value={365}>365 days</option>
                </select>
              </div>
              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={orgSettings.anonymizeCopilot}
                  onChange={(e) => updateOrgSettings({ anonymizeCopilot: e.target.checked })}
                  className="mt-1"
                />
                <span className="text-[13px] text-[var(--sahay-body)]">
                  <strong className="block text-[var(--sahay-heading)]">Redact PII before Copilot inference</strong>
                  Strip email addresses and personal numbers from vector chunks before LLM prompt injection.
                </span>
              </label>
              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={orgSettings.humanReviewRequired}
                  onChange={(e) => updateOrgSettings({ humanReviewRequired: e.target.checked })}
                  className="mt-1"
                />
                <span className="text-[13px] text-[var(--sahay-body)]">
                  <strong className="block text-[var(--sahay-heading)]">Require Human Review Notice</strong>
                  Keep mandatory human-review verification disclosures active on employee risk insights.
                </span>
              </label>
            </div>
          )}

          {section === "notifications" && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Notification Preferences</h2>
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <span className="text-[13px] text-[var(--sahay-heading)] font-medium">
                  Slack Priority Signal Digest
                </span>
                <input
                  type="checkbox"
                  checked={orgSettings.slackDigestEnabled}
                  onChange={(e) => updateOrgSettings({ slackDigestEnabled: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <span className="text-[13px] text-[var(--sahay-heading)] font-medium">
                  Weekly Executive Workforce Brief
                </span>
                <input
                  type="checkbox"
                  checked={orgSettings.weeklyExecutiveReport}
                  onChange={(e) => updateOrgSettings({ weeklyExecutiveReport: e.target.checked })}
                />
              </label>
            </div>
          )}

          {section === "audit" && (
            <div className="space-y-3">
              <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--sahay-primary)]" /> Audit Log
              </h2>
              <p className="text-[13px] text-[var(--sahay-muted)]">
                Immutable backend audit log streaming requires dedicated audit storage middleware. Local session changes are persisted per browser workspace.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
