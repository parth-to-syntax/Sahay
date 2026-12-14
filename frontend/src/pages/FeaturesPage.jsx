import { Link } from "react-router-dom";
import {
  Activity,
  Bot,
  Calendar,
  Database,
  Eye,
  FileBarChart2,
  GitBranch,
  Layers,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";
import { PublicVideoBackdrop } from "../components/layout/PublicVideoBackdrop";

const MODULE_DETAILS = [
  {
    icon: Activity,
    title: "Workforce Overview",
    summary: "Executive pulse metrics across employee health score, active review queues, department trends, and system sync freshness.",
  },
  {
    icon: Users,
    title: "Employee 360 Directory",
    summary: "Filterable roster paired with deep profile workspaces spanning 30/60/90-day sentiment history, open commitments, and source citations.",
  },
  {
    icon: ShieldAlert,
    title: "Retention & Engagement Intelligence",
    summary: "Hybrid scoring engine surfaces sustained strain and 30-day momentum deltas while enforcing mandatory human judgment.",
  },
  {
    icon: Calendar,
    title: "Meeting Intelligence",
    summary: "Syncs Google Calendar schedules and Fireflies transcripts into structured 1:1 pre-meeting briefs and unresolved action item lists.",
  },
  {
    icon: Bot,
    title: "AI HR Copilot",
    summary: "Metadata-filtered Retrieval-Augmented Generation enables natural-language organizational queries with verifiable transcript citations.",
  },
  {
    icon: Layers,
    title: "Integrations & Connectors",
    summary: "First-class connectors for BambooHR, Google Calendar, Fireflies, and Slack telemetry with live health and ingestion checks.",
  },
  {
    icon: GitBranch,
    title: "Asynchronous SQS Workers",
    summary: "Decoupled AWS Lambda + SQS ingestion and analysis pipelines process transcripts and signals reliably at organizational scale.",
  },
  {
    icon: FileBarChart2,
    title: "Executive Reporting",
    summary: "Export clean CSV workforce rosters and JSON governance snapshots without proprietary lock-in.",
  },
];

export function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] relative">
      <PublicVideoBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-[34px] sm:text-[40px] font-bold tracking-tight text-[var(--sahay-heading)]">
            Every workforce intelligence capability in one unified platform
          </h1>
          <p className="text-[15.5px] text-[var(--sahay-muted)] leading-relaxed">
            Explore the eight integrated modules inside SAHAY — built to give HR leaders, HRBPs, and managers clear context before conversations happen.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/signup" className="sahay-btn-primary px-5 py-2.5 text-[13.5px]">
              Start Free Trial
            </Link>
            <Link to="/pricing" className="sahay-btn-secondary px-5 py-2.5 text-[13.5px]">
              View Pricing
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {MODULE_DETAILS.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.title} className="sahay-card p-5 space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{m.title}</h2>
                <p className="text-[13px] text-[var(--sahay-muted)] leading-relaxed">{m.summary}</p>
              </div>
            );
          })}
        </div>

        {/* Merged Security & Responsible AI Section */}
        <section id="security" className="pt-6 border-t border-[var(--sahay-border)] space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-primary)]">
              <ShieldCheck className="w-4 h-4" /> Security &amp; Responsible People AI
            </div>
            <h2 className="text-[24px] font-semibold text-[var(--sahay-heading)]">
              Built around workforce trust and strict human accountability
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                icon: UserCheck,
                title: "Mandatory Human-in-the-Loop Governance",
                detail:
                  "All retention and sentiment telemetry acts as decision support for HR managers — never autonomous HR judgments.",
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
                title: "Isolated Demo vs. Live Tenant Data",
                detail:
                  "Sample Demo Workspace records are strictly separated from live organization APIs and never mix into real metrics.",
              },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="sahay-card p-5 space-y-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{c.title}</h3>
                  <p className="text-[13px] text-[var(--sahay-body)] leading-relaxed">{c.detail}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
