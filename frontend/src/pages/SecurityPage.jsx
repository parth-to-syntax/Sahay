import { Link } from "react-router-dom";
import { Database, Eye, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";
import { PublicVideoBackdrop } from "../components/layout/PublicVideoBackdrop";

const CONTROLS = [
  {
    icon: UserCheck,
    title: "Mandatory Human-in-the-Loop Governance",
    detail:
      "SAHAY explicitly treats all retention and sentiment telemetry as decision-support signals for HR managers — never autonomous HR judgments.",
  },
  {
    icon: Lock,
    title: "PII-Aware Preprocessing & Access Scoping",
    detail:
      "Direct identifiers are guarded prior to downstream synthesis, and Copilot queries obey organization and metadata access filters.",
  },
  {
    icon: Eye,
    title: "Traceable Citations Over Black-Box Claims",
    detail:
      "Every organizational insight and AI Copilot output surfaces source citations, timestamps, and model uncertainty levels.",
  },
  {
    icon: Database,
    title: "Configurable Retention & Demo Isolation",
    detail:
      "Administrators manage retention windows and organization-scoped workspaces; Sample Demo Workspace records never mix with production tenants.",
  },
];

export function SecurityPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] relative">
      <PublicVideoBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-primary)]">
            <ShieldCheck className="w-4 h-4" /> Trust &amp; Privacy Architecture
          </div>
          <h1 className="text-[34px] font-bold tracking-tight text-[var(--sahay-heading)]">
            Built around workforce trust and strict human accountability
          </h1>
          <p className="text-[15px] text-[var(--sahay-muted)] leading-relaxed max-w-3xl">
            People data demands clear technical safeguards and honest operational transparency. Below are the controls implemented in SAHAY&apos;s architecture today.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CONTROLS.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="sahay-card p-6 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-[16px] font-semibold text-[var(--sahay-heading)]">{c.title}</h2>
                <p className="text-[13.5px] text-[var(--sahay-body)] leading-relaxed">{c.detail}</p>
              </div>
            );
          })}
        </div>

        <div className="sahay-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
              Inspect data controls in your workspace settings
            </h3>
            <p className="text-[13px] text-[var(--sahay-muted)] mt-0.5">
              Review retention windows, role permissions, and Copilot anonymization preferences inside Organization Settings.
            </p>
          </div>
          <Link to="/signup" className="sahay-btn-primary px-4 py-2 shrink-0">
            Create Workspace
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
