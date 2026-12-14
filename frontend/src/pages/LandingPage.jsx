import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Bot,
  Calendar,
  ChevronDown,
  Layers,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";
import { SignalConstellation3D, Tilt3DGlassStage } from "../components/landing/Hero3DStage";
import { PricingCard } from "../components/ui/PricingCard";
import { StatusBadge } from "../components/ui/StatusBadge";
import { LAUNCH_PLANS, useSaas } from "../context/SaasContext";
import { DEMO_SUMMARY } from "../data/demoWorkspace";

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260302_085640_276ea93b-d7da-4418-a09b-2aa5b490e838.mp4";

const CORE_PILLARS = [
  {
    icon: Activity,
    title: "Workforce Overview & Trends",
    description:
      "Track organization-wide health scores, sentiment trajectories, and department breakdowns without manual spreadsheet rollups.",
  },
  {
    icon: Users,
    title: "360-Degree Employee Intelligence",
    description:
      "Review longitudinal 30/60/90-day sentiment history, open commitments, and human-reviewed observations in one workspace.",
  },
  {
    icon: Calendar,
    title: "Executive Meeting Intelligence",
    description:
      "Generate structured pre-meeting 1:1 briefs from past transcripts and upcoming Google Calendar invitations automatically.",
  },
  {
    icon: Bot,
    title: "Grounded AI HR Copilot",
    description:
      "Ask natural-language workforce questions answered by metadata-filtered RAG retrieval with explicit source citations.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Connect Workplace Systems",
    detail:
      "Authorize BambooHR roster metadata, Google Calendar 1:1 schedules, Slack channel telemetry, and Fireflies transcripts.",
  },
  {
    step: "02",
    title: "Async Queue & Hybrid Analysis",
    detail:
      "Events flow through SQS-backed workers running PII-aware preprocessing, DistilBERT sentiment classification, and Groq context analysis.",
  },
  {
    step: "03",
    title: "Grounded Vector Retrieval",
    detail:
      "Conversation transcripts and signals are chunked and scoped by metadata filters before surfacing answers to HR leaders.",
  },
  {
    step: "04",
    title: "Proactive Human-Led Action",
    detail:
      "Managers receive structured 1:1 preparation briefs and review flags — decisions always stay with people leaders.",
  },
];

const USE_CASES = [
  {
    audience: "Startups (20–200 employees)",
    title: "Spot team overload before unexpected attrition",
    detail:
      "Notice sustained workload pressure or repeated unaddressed blockers across sprint boundaries so People Ops can step in early.",
  },
  {
    audience: "Distributed & Remote Teams",
    title: "Keep managers aligned across asynchronous time zones",
    detail:
      "Enter every 1:1 with clear context on previous commitments, recent deliverables, and sensitive topics requiring follow-up.",
  },
  {
    audience: "CHROs & HR Business Partners",
    title: "Prepare leadership reviews with traceable evidence",
    detail:
      "Replace anecdotal assumptions with trend summaries backed by cited conversation records and clear confidence indicators.",
  },
];

const LANDING_FAQS = [
  {
    q: "Does SAHAY automate performance evaluations or firing decisions?",
    a: "No. SAHAY never renders automated employee judgments or performance scores. Inferred retention and workload signals are explicitly flagged for mandatory human review.",
  },
  {
    q: "What systems does SAHAY integrate with today?",
    a: "SAHAY supports BambooHR employee directories, Google Calendar scheduling, Fireflies meeting transcripts, and Slack webhook / batch signal ingestion.",
  },
  {
    q: "Can we evaluate the interface without connecting company credentials?",
    a: "Yes. You can launch the isolated Sample Demo Workspace at any time to explore realistic fictional telemetry without hitting external customer connectors.",
  },
  {
    q: "Are subscription tiers configurable before commercial rollout?",
    a: "Yes. Starter ($49/mo), Growth ($149/mo), and Business ($399/mo) represent proposed launch pricing prepared for Stripe billing integration.",
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { switchOrganization, loginUser } = useSaas();
  const videoRef = useRef(null);
  const [motionPaused, setMotionPaused] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false
      : false
  );
  const [openFaq, setOpenFaq] = useState(0);
  const [previewTab, setPreviewTab] = useState("overview");

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    if (motionPaused) {
      v.pause();
    } else {
      v.play().catch(() => {});
    }
  }, [motionPaused]);

  function openDemoWorkspace() {
    switchOrganization("demo");
    loginUser({ name: "Demo Visitor", email: "demo@northstar.demo", role: "CHRO Preview" });
    navigate("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] text-[var(--sahay-body)]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Video + 3D + Glassmorphic Hero */}
        <section className="relative overflow-hidden border-b border-[var(--sahay-border)]">
          {/* Ambient Background Video Layer */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <video
              ref={videoRef}
              autoPlay={!motionPaused}
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              className="w-full h-full object-cover opacity-55 dark:opacity-35"
              style={{ transform: "scaleY(-1)" }}
            >
              <source src={HERO_VIDEO_URL} type="video/mp4" />
            </video>

            {/* Theme-aware radial + vertical gradient blend so foreground contrast stays crisp */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to bottom, color-mix(in oklab, var(--sahay-bg) 32%, transparent) 0%, color-mix(in oklab, var(--sahay-bg) 78%, transparent) 55%, var(--sahay-bg) 96%)",
              }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-16 lg:pb-20 space-y-12">
            {/* Hero Top Row: Editorial Copy + Interactive 3D Signal Sphere */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="sahay-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-medium text-[var(--sahay-primary)]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Workforce Intelligence for Modern People Teams
                  </div>
                  <button
                    type="button"
                    onClick={() => setMotionPaused((prev) => !prev)}
                    aria-label={motionPaused ? "Play ambient background animation" : "Pause ambient background animation"}
                    className="sahay-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium text-[var(--sahay-heading)] hover:border-[var(--sahay-primary)]/40 transition-colors"
                  >
                    {motionPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    {motionPaused ? "Play visuals" : "Pause visuals"}
                  </button>
                </div>

                <h1
                  className="text-[40px] sm:text-[54px] lg:text-[60px] font-semibold tracking-tight text-[var(--sahay-heading)] leading-[1.05]"
                  style={{ fontFamily: "'Geist', var(--font-sans)" }}
                >
                  Turn workforce signals into{" "}
                  <span
                    className="italic font-normal text-[var(--sahay-primary)]"
                    style={{
                      fontFamily: "'Instrument Serif', Georgia, serif",
                      fontSize: "1.12em",
                      letterSpacing: "-0.01em",
                    }}
                  >
                    meaningful
                  </span>{" "}
                  people decisions.
                </h1>

                <p className="text-[16px] sm:text-[17px] text-[var(--sahay-body)] leading-relaxed max-w-2xl">
                  SAHAY connects your workplace systems to uncover workforce trends, prepare structured 1:1 conversations, and surface grounded Copilot insights before issues escalate.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/signup"
                    className="sahay-btn-primary inline-flex items-center gap-2 px-6 py-3 text-[14px] shadow-md"
                  >
                    Start Free Trial
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={openDemoWorkspace}
                    className="sahay-glass inline-flex items-center gap-2 px-5 py-3 rounded-lg text-[14px] font-medium text-[var(--sahay-heading)] hover:border-[var(--sahay-primary)]/45 transition-colors"
                  >
                    Explore Demo Workspace
                  </button>
                  <a
                    href="#features"
                    className="px-3.5 py-2.5 text-[13.5px] font-medium text-[var(--sahay-heading)] hover:text-[var(--sahay-primary)] transition-colors"
                  >
                    See features ↓
                  </a>
                </div>
              </div>

              {/* Right 3D Signal Constellation in Glass Orb Container */}
              <div className="lg:col-span-5">
                <div className="sahay-glass rounded-2xl p-4 relative overflow-hidden h-[320px] sm:h-[360px] flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[11.5px] relative z-10">
                    <span className="font-semibold text-[var(--sahay-heading)]">
                      3D Signal Topology
                    </span>
                    <StatusBadge variant="primary" dot>
                      Drag / Hover to Rotate
                    </StatusBadge>
                  </div>

                  <div className="absolute inset-0">
                    <SignalConstellation3D paused={motionPaused} />
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] text-[var(--sahay-muted)] pointer-events-none">
                    <span>BambooHR · Calendar · Fireflies · Slack</span>
                    <span>RAG + DistilBERT + Groq</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3D Perspective-Tilting Glassmorphic Platform Showcase */}
            <Tilt3DGlassStage>
              <div className="sahay-glass rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--sahay-border)]/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--sahay-danger)]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--sahay-warning)]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--sahay-success)]/70" />
                    <span className="ml-2 text-[12px] font-medium text-[var(--sahay-muted)]">
                      app.sahay.work · Interactive Glass Preview
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[
                      { id: "overview", label: "Workforce Overview" },
                      { id: "brief", label: "1:1 Meeting Brief" },
                      { id: "copilot", label: "AI HR Copilot" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPreviewTab(t.id)}
                        className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                          previewTab === t.id
                            ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                            : "text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface)]/60"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {previewTab === "overview" && (
                  <div className="p-6 space-y-5">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        { label: "Employees Monitored", val: String(DEMO_SUMMARY.totalEmployees), sub: "Sample workspace roster" },
                        { label: "Workforce Health", val: `${DEMO_SUMMARY.averageHealthScore}/100`, sub: "Aggregated index" },
                        { label: "Requiring Review", val: String(DEMO_SUMMARY.atRiskEmployees), sub: "Human check-in queued" },
                        { label: "Upcoming 1:1s", val: String(DEMO_SUMMARY.meetingsThisWeek), sub: "Briefs ready" },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="sahay-card p-4 bg-[var(--sahay-surface)]/90"
                          style={{ transform: "translateZ(20px)" }}
                        >
                          <div className="text-[12px] font-medium text-[var(--sahay-muted)]">{kpi.label}</div>
                          <div className="text-[24px] font-semibold text-[var(--sahay-heading)] mt-1 tabular-nums">
                            {kpi.val}
                          </div>
                          <div className="text-[11.5px] text-[var(--sahay-muted)] mt-0.5">{kpi.sub}</div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="lg:col-span-2 sahay-card p-4 space-y-2.5 bg-[var(--sahay-surface)]/90">
                        <div className="flex items-center justify-between">
                          <span className="text-[13.5px] font-semibold text-[var(--sahay-heading)]">
                            Priority Attention Signals (Sample Data)
                          </span>
                          <StatusBadge variant="primary">Human Review Required</StatusBadge>
                        </div>
                        {DEMO_SUMMARY.employees.slice(0, 3).map((emp) => (
                          <div
                            key={emp.id}
                            className="rounded-lg border border-[var(--sahay-border)] px-3.5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--sahay-heading)]">
                                {emp.name} · <span className="font-normal text-[var(--sahay-muted)]">{emp.dept}</span>
                              </div>
                              <div className="text-[12px] text-[var(--sahay-body)] truncate">{emp.riskSummary}</div>
                            </div>
                            <StatusBadge variant={emp.riskLevel === "High" ? "warning" : "success"}>
                              {emp.healthScore}/100
                            </StatusBadge>
                          </div>
                        ))}
                      </div>

                      <div className="sahay-card p-4 flex flex-col justify-between space-y-3 bg-[var(--sahay-surface)]/90">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[var(--sahay-heading)]">
                            Interactive Demo Mode
                          </div>
                          <p className="text-[12.5px] text-[var(--sahay-muted)] mt-1 leading-relaxed">
                            Inspect all modules — Overview, Employee 360, Meetings, AI Copilot — preloaded with isolated sample data.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={openDemoWorkspace}
                          className="sahay-btn-primary w-full py-2.5 text-[13px]"
                        >
                          Open Full Demo Workspace
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === "brief" && (
                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="sahay-card p-5 space-y-3 bg-[var(--sahay-surface)]/90">
                      <StatusBadge variant="primary">Pre-Meeting 1:1 Brief</StatusBadge>
                      <h3 className="text-[16px] font-semibold text-[var(--sahay-heading)]">
                        Weekly 1:1 &amp; On-Call Load Review
                      </h3>
                      <p className="text-[13px] text-[var(--sahay-body)] leading-relaxed">
                        Recent conversation history surfaces sustained incident rotation strain and stalled refactoring focus blocks.
                      </p>
                    </div>
                    <div className="sahay-card p-5 space-y-2.5 bg-[var(--sahay-surface)]/90">
                      <div className="text-[13px] font-semibold text-[var(--sahay-heading)]">Suggested Questions</div>
                      <div className="rounded-lg bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] p-3 text-[12.5px] text-[var(--sahay-heading)]">
                        “Which parts of this week&apos;s on-call runbook created the most manual toil?”
                      </div>
                      <div className="rounded-lg bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] p-3 text-[12.5px] text-[var(--sahay-heading)]">
                        “How should we rebalance secondary coverage before next release?”
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === "copilot" && (
                  <div className="p-6 space-y-3">
                    <div className="sahay-card p-4 text-[13px] bg-[var(--sahay-surface)]/90">
                      <span className="font-semibold text-[var(--sahay-primary)]">HRBP Query:</span>{" "}
                      “What are the emerging workload concerns across departments over the last 30 days?”
                    </div>
                    <div className="sahay-card p-4 text-[13px] space-y-2 bg-[var(--sahay-surface)]/90">
                      <div className="font-semibold text-[var(--sahay-heading)]">SAHAY AI HR Copilot (RAG Grounded)</div>
                      <p className="text-[var(--sahay-body)] leading-relaxed">
                        Engineering infrastructure notes show elevated on-call fatigue following consecutive release rotations, while Enterprise Sales flagged QA/Security turnaround latency.
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <StatusBadge variant="neutral">Source: Fireflies Transcript</StatusBadge>
                        <StatusBadge variant="neutral">Scope: 30d Department Filter</StatusBadge>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Tilt3DGlassStage>
          </div>
        </section>

        {/* Core Platform Features Showcase */}
        <section id="features" className="py-16 bg-[var(--sahay-surface)] border-b border-[var(--sahay-border)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-[28px] sm:text-[32px] font-semibold text-[var(--sahay-heading)] tracking-tight">
                  From scattered signals to calm, actionable intelligence
                </h2>
                <p className="mt-2 text-[14.5px] text-[var(--sahay-muted)]">
                  Core capabilities built specifically for HR leaders and People Operations teams.
                </p>
              </div>
              <Link to="/features" className="sahay-btn-secondary px-4 py-2 shrink-0">
                Explore All Features →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {CORE_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="sahay-glass rounded-xl p-5 space-y-3 hover:-translate-y-0.5 transition-transform"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{item.title}</h3>
                    <p className="text-[13px] text-[var(--sahay-muted)] leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl">
            <h2 className="text-[26px] font-semibold text-[var(--sahay-heading)] tracking-tight">
              How SAHAY works under the hood
            </h2>
            <p className="mt-2 text-[14px] text-[var(--sahay-muted)]">
              Deterministic scoring, metadata-scoped retrieval, and asynchronous AWS processing built for clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.step} className="sahay-card p-5 space-y-2.5">
                <span className="text-[12px] font-bold text-[var(--sahay-primary)] tracking-wider">
                  STEP {step.step}
                </span>
                <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{step.title}</h3>
                <p className="text-[13px] text-[var(--sahay-muted)] leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Integrations & Trust Split */}
        <section className="border-t border-[var(--sahay-border)] bg-[var(--sahay-surface)] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="sahay-card p-6 bg-[var(--sahay-bg)] space-y-4">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--sahay-primary)] uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                Connected Workplace Stack
              </div>
              <h3 className="text-[22px] font-semibold text-[var(--sahay-heading)]">
                Syncs cleanly with tools your organization already relies on
              </h3>
              <div className="grid grid-cols-2 gap-3 pt-2">
                {[
                  { name: "BambooHR", role: "Employee Directory & Hierarchy" },
                  { name: "Google Calendar", role: "1:1 Cadence & Participants" },
                  { name: "Fireflies", role: "Transcript & Action Items" },
                  { name: "Slack", role: "Webhook & Signal Telemetry" },
                ].map((c) => (
                  <div key={c.name} className="sahay-card p-3.5">
                    <div className="text-[14px] font-semibold text-[var(--sahay-heading)]">{c.name}</div>
                    <div className="text-[12px] text-[var(--sahay-muted)] mt-0.5">{c.role}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sahay-card p-6 bg-[var(--sahay-bg)] space-y-4">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--sahay-primary)] uppercase tracking-wider">
                <Lock className="w-4 h-4" />
                Responsible People AI
              </div>
              <h3 className="text-[22px] font-semibold text-[var(--sahay-heading)]">
                Guardrails designed for ethical workforce intelligence
              </h3>
              <ul className="space-y-3 pt-1">
                {[
                  "Mandatory human review — SAHAY surfaces signals and evidence, never automated HR decisions.",
                  "PII redaction workflows protect private identifiers before narrative synthesis.",
                  "Organization-scoped data isolation and configurable retention policies.",
                  "Every Copilot claim links back to traceable meeting or observation sources.",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[13.5px] text-[var(--sahay-body)]">
                    <ShieldCheck className="w-4 h-4 text-[var(--sahay-primary)] shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/security"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sahay-primary)] hover:underline pt-1"
              >
                Read our Security &amp; Privacy architecture <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Use-case scenarios */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-[26px] font-semibold text-[var(--sahay-heading)] tracking-tight">
              Built for modern People Operations workflows
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {USE_CASES.map((u) => (
              <div key={u.title} className="sahay-card p-5 space-y-2.5">
                <StatusBadge variant="primary">{u.audience}</StatusBadge>
                <h3 className="text-[16px] font-semibold text-[var(--sahay-heading)] pt-1">{u.title}</h3>
                <p className="text-[13px] text-[var(--sahay-muted)] leading-relaxed">{u.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing Preview */}
        <section className="border-t border-[var(--sahay-border)] bg-[var(--sahay-surface)] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="text-[28px] font-semibold text-[var(--sahay-heading)] tracking-tight">
                Transparent plans aligned to team size
              </h2>
              <p className="mt-2 text-[14px] text-[var(--sahay-muted)]">
                Proposed launch tiers configurable as your organization grows.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {LAUNCH_PLANS.map((plan) => (
                <PricingCard
                  key={plan.id}
                  plan={plan}
                  ctaLabel={`Start ${plan.name} Trial`}
                  onSelect={() => navigate(`/signup?plan=${plan.id}`)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-[26px] font-semibold text-[var(--sahay-heading)] text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="sahay-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left"
                  >
                    <span className="text-[14px] font-semibold text-[var(--sahay-heading)]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--sahay-muted)] shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-[13.5px] text-[var(--sahay-body)] leading-relaxed border-t border-[var(--sahay-border)] pt-3">
                      {item.a}
                    </div>
                  )}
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
