import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Minus } from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";
import { PublicVideoBackdrop } from "../components/layout/PublicVideoBackdrop";
import { PricingCard } from "../components/ui/PricingCard";
import { StatusBadge } from "../components/ui/StatusBadge";
import { LAUNCH_PLANS } from "../context/SaasContext";

const COMPARISON_ROWS = [
  { feature: "Employee seats included", starter: "Up to 50", growth: "Up to 200", business: "Up to 500" },
  { feature: "Workforce Overview & KPIs", starter: true, growth: true, business: true },
  { feature: "Employee Intelligence Profiles", starter: "Basic", growth: "Full 360", business: "Full 360 + Custom" },
  { feature: "Retention Signal Monitoring", starter: false, growth: true, business: true },
  { feature: "Meeting Intelligence Briefs", starter: "Basic summaries", growth: "Full pre-meeting briefs", business: "Full + Exportable" },
  { feature: "AI HR Copilot (RAG)", starter: "500 queries/mo", growth: "2,500 queries/mo", business: "10,000 queries/mo" },
  { feature: "Historical Sentiment Trends", starter: "30 days", growth: "90 days", business: "Custom retention" },
  { feature: "Access Controls & Audit Logs", starter: "Standard roles", growth: "RBAC + Team invites", business: "Enhanced governance" },
  { feature: "Support", starter: "Standard", growth: "Priority", business: "Priority + Onboarding" },
];

const PRICING_FAQ = [
  {
    q: "Are these launch prices final?",
    a: "Starter ($49/mo), Growth ($149/mo), and Business ($399/mo) are proposed launch plans stored cleanly in workspace configuration so adjustments remain simple.",
  },
  {
    q: "How do monthly and annual billing cycles differ?",
    a: "Annual billing offers an approximate 20% discount compared to monthly billing.",
  },
  {
    q: "Does SAHAY charge automatically inside the app?",
    a: "No. Subscription checkout hooks (such as Stripe Billing) require backend payment integration before live card charges are activated.",
  },
];

function renderCell(val) {
  if (val === true) return <Check className="w-4 h-4 text-[var(--sahay-primary)] mx-auto" />;
  if (val === false) return <Minus className="w-4 h-4 text-[var(--sahay-muted)] mx-auto" />;
  return <span className="text-[12.5px] font-medium text-[var(--sahay-body)]">{val}</span>;
}

export function PricingPage() {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState("monthly");

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] relative">
      <PublicVideoBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <StatusBadge variant="primary">Demo Pricing Preview — Stripe Integration Planned</StatusBadge>
          <h1 className="text-[34px] sm:text-[42px] font-bold tracking-tight text-[var(--sahay-heading)]">
            Predictable pricing for growing people teams
          </h1>
          <p className="text-[15px] text-[var(--sahay-muted)]">
            Sample launch tiers shown for product demonstration. Live Stripe checkout and billing webhooks will be connected before commercial launch.
          </p>

          <div className="inline-flex items-center rounded-xl border border-[var(--sahay-border)] bg-[var(--sahay-surface)] p-1 mt-3">
            <button
              type="button"
              onClick={() => setBillingCycle("monthly")}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                billingCycle === "monthly"
                  ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                  : "text-[var(--sahay-muted)]"
              }`}
            >
              Monthly billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("yearly")}
              className={`px-4 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                billingCycle === "yearly"
                  ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                  : "text-[var(--sahay-muted)]"
              }`}
            >
              Yearly (Save 20%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {LAUNCH_PLANS.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              billingCycle={billingCycle}
              ctaLabel={`Choose ${plan.name}`}
              onSelect={() => navigate(`/signup?plan=${plan.id}`)}
            />
          ))}
        </div>

        {/* Comparison Table */}
        <section className="space-y-4">
          <h2 className="text-[22px] font-semibold text-[var(--sahay-heading)] text-center">
            Plan Comparison
          </h2>
          <div className="sahay-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)] text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
                    <th className="py-3.5 px-4">Capability</th>
                    <th className="py-3.5 px-4 text-center">Starter</th>
                    <th className="py-3.5 px-4 text-center text-[var(--sahay-primary)]">Growth</th>
                    <th className="py-3.5 px-4 text-center">Business</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sahay-border)] text-[13px]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-[var(--sahay-surface-secondary)]/40">
                      <td className="py-3 px-4 font-medium text-[var(--sahay-heading)]">{row.feature}</td>
                      <td className="py-3 px-4 text-center">{renderCell(row.starter)}</td>
                      <td className="py-3 px-4 text-center bg-[var(--sahay-accent-soft)]/35">{renderCell(row.growth)}</td>
                      <td className="py-3 px-4 text-center">{renderCell(row.business)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Pricing FAQ */}
        <section className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-[22px] font-semibold text-[var(--sahay-heading)] text-center">Pricing FAQ</h2>
          <div className="grid grid-cols-1 gap-3">
            {PRICING_FAQ.map((f) => (
              <div key={f.q} className="sahay-card p-5 space-y-1.5">
                <h3 className="text-[14.5px] font-semibold text-[var(--sahay-heading)]">{f.q}</h3>
                <p className="text-[13px] text-[var(--sahay-muted)] leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
