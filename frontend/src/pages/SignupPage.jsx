import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicVideoBackdrop } from "../components/layout/PublicVideoBackdrop";
import { StatusBadge } from "../components/ui/StatusBadge";
import { LAUNCH_PLANS, useSaas } from "../context/SaasContext";

const STEPS = [
  "Create Organization",
  "Company Size",
  "Primary HR Goals",
  "Integrations",
  "Permissions & Guardrails",
  "Launch Analysis",
];

const HR_GOALS = [
  "Retention Signal Monitoring",
  "Workload & Burnout Prevention",
  "Executive 1:1 Meeting Preparation",
  "Department Sentiment Visibility",
  "Cross-System AI HR Copilot",
];

const CONNECTORS = [
  { id: "bamboohr", name: "BambooHR", note: "Employee directory & managers" },
  { id: "google_calendar", name: "Google Calendar", note: "1:1 schedules & attendees" },
  { id: "fireflies", name: "Fireflies", note: "Transcript summaries & follow-ups" },
  { id: "slack", name: "Slack", note: "Communication signal telemetry" },
];

export function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { createWorkspaceFromOnboarding, pushToast } = useSaas();

  const initialPlan = searchParams.get("plan") || "growth";

  const [step, setStep] = useState(0);
  const [orgName, setOrgName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [companySize, setCompanySize] = useState("20-200");
  const [planId, setPlanId] = useState(
    LAUNCH_PLANS.some((p) => p.id === initialPlan) ? initialPlan : "growth"
  );
  const [goals, setGoals] = useState(["Retention Signal Monitoring", "Executive 1:1 Meeting Preparation"]);
  const [selectedIntegrations, setSelectedIntegrations] = useState(["google_calendar"]);
  const [humanReviewRequired, setHumanReviewRequired] = useState(true);
  const [anonymizeCopilot, setAnonymizeCopilot] = useState(true);
  const [stepError, setStepError] = useState("");

  function toggleGoal(goal) {
    setGoals((prev) => (prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]));
  }

  function toggleConnector(id) {
    setSelectedIntegrations((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  function handleNext() {
    setStepError("");
    if (step === 0) {
      if (!orgName.trim() || !fullName.trim() || !email.trim()) {
        setStepError("Please enter your organization name, full name, and work email.");
        return;
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  function finishOnboarding({ useDemoWorkspace = false } = {}) {
    createWorkspaceFromOnboarding({
      orgName: useDemoWorkspace ? "Sahay Sample Workspace (Demo)" : orgName.trim() || "New Organization",
      fullName: fullName.trim() || "People Ops Lead",
      email: email.trim() || "leader@organization.work",
      companySize,
      planId,
      goals,
      useDemoWorkspace,
    });
    pushToast({
      title: useDemoWorkspace ? "Demo Workspace ready" : "Organization workspace provisioned",
      description: useDemoWorkspace
        ? "Exploring isolated sample records."
        : "Connect integrations in Settings & Integrations when ready.",
      variant: "success",
    });
    navigate("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] relative">
      <PublicVideoBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 max-w-3xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusBadge variant="primary">
              Step {step + 1} of {STEPS.length}
            </StatusBadge>
            <h1 className="text-[26px] font-semibold text-[var(--sahay-heading)] mt-1">
              {STEPS[step]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => finishOnboarding({ useDemoWorkspace: true })}
            className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--sahay-primary)]" />
            Skip &amp; Explore Demo Workspace
          </button>
        </div>

        {/* Progress Bar */}
        <div className="grid grid-cols-6 gap-1.5" aria-label="Onboarding progress">
          {STEPS.map((label, idx) => (
            <div
              key={label}
              title={label}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? "bg-[var(--sahay-primary)]" : "bg-[var(--sahay-border)]"
              }`}
            />
          ))}
        </div>

        <div className="sahay-card p-6 sm:p-8 space-y-6">
          {stepError && (
            <div className="rounded-lg border border-[var(--sahay-danger)]/35 bg-[var(--sahay-danger-bg)] px-3.5 py-2 text-[12.5px] text-[var(--sahay-danger)]">
              {stepError}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[var(--sahay-heading)] mb-1">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Acme Robotics Inc."
                  className="sahay-input w-full px-3.5 py-2.5"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium text-[var(--sahay-heading)] mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="sahay-input w-full px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[var(--sahay-heading)] mb-1">
                    Work Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@acme.io"
                    className="sahay-input w-full px-3.5 py-2.5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[var(--sahay-heading)] mb-1.5">
                  Proposed Launch Tier
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {LAUNCH_PLANS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlanId(p.id)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        planId === p.id
                          ? "border-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)]"
                          : "border-[var(--sahay-border)]"
                      }`}
                    >
                      <div className="text-[13px] font-semibold text-[var(--sahay-heading)]">{p.name}</div>
                      <div className="text-[12px] text-[var(--sahay-muted)]">${p.monthlyPrice}/mo</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-[13.5px] text-[var(--sahay-muted)]">
                Select your current headcount band to configure department rollups and seat thresholds.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "20-50", label: "20–50 employees", note: "Early-stage startup" },
                  { id: "20-200", label: "51–200 employees", note: "Scaling org" },
                  { id: "200-2000", label: "200–2,000 employees", note: "Mid-market HRBP teams" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCompanySize(opt.id)}
                    className={`p-4 rounded-xl border text-left ${
                      companySize === opt.id
                        ? "border-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)]"
                        : "border-[var(--sahay-border)]"
                    }`}
                  >
                    <div className="text-[14px] font-semibold text-[var(--sahay-heading)]">{opt.label}</div>
                    <div className="text-[12px] text-[var(--sahay-muted)] mt-0.5">{opt.note}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-[13.5px] text-[var(--sahay-muted)]">
                Select the outcomes your People Operations team prioritizes first.
              </p>
              <div className="space-y-2">
                {HR_GOALS.map((goal) => {
                  const selected = goals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={`w-full px-4 py-3 rounded-lg border flex items-center justify-between text-left text-[13.5px] ${
                        selected
                          ? "border-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)] text-[var(--sahay-heading)] font-medium"
                          : "border-[var(--sahay-border)] text-[var(--sahay-body)]"
                      }`}
                    >
                      <span>{goal}</span>
                      {selected && <CheckCircle2 className="w-4 h-4 text-[var(--sahay-primary)]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-[13.5px] text-[var(--sahay-muted)]">
                Mark systems to authorize inside Integrations later, or continue directly into the sample demo workspace.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CONNECTORS.map((c) => {
                  const selected = selectedIntegrations.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleConnector(c.id)}
                      className={`p-4 rounded-xl border text-left ${
                        selected
                          ? "border-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)]"
                          : "border-[var(--sahay-border)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[14px] font-semibold text-[var(--sahay-heading)]">{c.name}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[var(--sahay-primary)]" />}
                      </div>
                      <p className="text-[12px] text-[var(--sahay-muted)] mt-1">{c.note}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <p className="text-[13.5px] text-[var(--sahay-muted)]">
                Configure mandatory review and AI privacy defaults for your workspace.
              </p>
              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanReviewRequired}
                  onChange={(e) => setHumanReviewRequired(e.target.checked)}
                  className="mt-1"
                />
                <span className="text-[13px] text-[var(--sahay-body)]">
                  <strong className="block text-[var(--sahay-heading)]">
                    Enforce mandatory human review flag
                  </strong>
                  Display explicit verification banners across all AI retention and workload signals.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[var(--sahay-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymizeCopilot}
                  onChange={(e) => setAnonymizeCopilot(e.target.checked)}
                  className="mt-1"
                />
                <span className="text-[13px] text-[var(--sahay-body)]">
                  <strong className="block text-[var(--sahay-heading)]">
                    PII redaction in AI Copilot synthesis
                  </strong>
                  Mask direct contact fields before LLM prompt assembly.
                </span>
              </label>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="sahay-card-muted p-4 space-y-2 text-[13px]">
                <div><strong className="text-[var(--sahay-heading)]">Organization:</strong> {orgName || "New Organization"}</div>
                <div><strong className="text-[var(--sahay-heading)]">Size Band:</strong> {companySize} employees</div>
                <div><strong className="text-[var(--sahay-heading)]">Selected Plan:</strong> {planId.toUpperCase()}</div>
                <div><strong className="text-[var(--sahay-heading)]">Goals:</strong> {goals.join(", ") || "Standard overview"}</div>
                <div><strong className="text-[var(--sahay-heading)]">Queued Connectors:</strong> {selectedIntegrations.join(", ") || "None (Manual setup later)"}</div>
              </div>
              <p className="text-[12.5px] text-[var(--sahay-muted)]">
                Choose whether to launch into your live workspace (backed by configured backend endpoints) or launch the isolated Sample Demo Workspace right away.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => finishOnboarding({ useDemoWorkspace: false })}
                  className="sahay-btn-primary py-2.5 px-4"
                >
                  Start Live Workspace Analysis
                </button>
                <button
                  type="button"
                  onClick={() => finishOnboarding({ useDemoWorkspace: true })}
                  className="sahay-btn-secondary py-2.5 px-4"
                >
                  Open Sample Demo Workspace
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[var(--sahay-border)]">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>

            {step < STEPS.length - 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="sahay-btn-primary inline-flex items-center gap-1.5 px-4 py-2"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
