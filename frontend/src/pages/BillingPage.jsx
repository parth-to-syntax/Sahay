import { useState } from "react";
import { AlertCircle, CreditCard, Receipt } from "lucide-react";
import { LAUNCH_PLANS, useSaas } from "../context/SaasContext";
import { PageHeader } from "../components/ui/PageHeader";
import { PricingCard } from "../components/ui/PricingCard";
import { UsageMeter } from "../components/ui/UsageMeter";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ConfirmationDialog } from "../components/ui/ConfirmationDialog";

export function BillingPage() {
  const { activeOrg, pushToast } = useSaas();
  const currentPlan =
    LAUNCH_PLANS.find((p) => p.id === activeOrg?.planId) || LAUNCH_PLANS[1];
  const [billingCycle, setBillingCycle] = useState(activeOrg?.billingCycle || "monthly");
  const [pendingPlan, setPendingPlan] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const employeeUsed = activeOrg?.isDemo ? 8 : 0;
  const aiUsed = activeOrg?.isDemo ? 140 : 0;

  function confirmPlanChange() {
    pushToast({
      title: `Stripe billing checkout required (${pendingPlan?.name})`,
      description:
        "Frontend billing controls are ready. Connect a backend Stripe Checkout endpoint before activating live paid plan changes.",
      variant: "warning",
    });
    setPendingPlan(null);
  }

  return (
    <div className="space-y-6">
      <ConfirmationDialog
        open={Boolean(pendingPlan)}
        title={`Switch workspace plan to ${pendingPlan?.name}`}
        description="Changing subscription tiers requires an active backend Stripe Checkout session. Continue to verify integration status."
        confirmLabel="Request Plan Change"
        onConfirm={confirmPlanChange}
        onCancel={() => setPendingPlan(null)}
      />

      <ConfirmationDialog
        open={cancelOpen}
        title="Cancel subscription"
        description="Subscription cancellation hooks are prepared for Stripe Customer Portal integration once billing backend routes are enabled."
        confirmLabel="Acknowledge"
        destructive
        onConfirm={() => {
          setCancelOpen(false);
          pushToast({
            title: "Billing portal integration pending",
            description: "No live recurring charge exists in this environment.",
            variant: "info",
          });
        }}
        onCancel={() => setCancelOpen(false)}
      />

      <PageHeader
        title="Billing & Subscription"
        subtitle="Inspect current plan capacity, employee and AI usage meters, and prepare plan transitions."
      />

      <div className="rounded-xl border border-[var(--sahay-warning)]/35 bg-[var(--sahay-warning-bg)] px-4 py-3 flex items-start gap-3 text-[13px] text-[var(--sahay-heading)]">
        <AlertCircle className="w-4 h-4 text-[var(--sahay-warning)] shrink-0 mt-0.5" />
        <div>
          <strong>Payment Gateway Status:</strong> Stripe Checkout &amp; Customer Portal backend routes are not configured yet. Plan prices reflect proposed launch tiers and no card transactions are processed here.
        </div>
      </div>

      {/* Plan Overview & Usage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 sahay-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
                Workspace Plan Configuration
              </span>
              <h2 className="text-[22px] font-semibold text-[var(--sahay-heading)] mt-1">
                {currentPlan.name} Plan
              </h2>
              <p className="text-[13px] text-[var(--sahay-muted)]">
                Proposed tier: ${billingCycle === "yearly" ? currentPlan.yearlyPrice : currentPlan.monthlyPrice}/mo ({billingCycle})
              </p>
            </div>
            <StatusBadge variant="primary">Launch Preview</StatusBadge>
          </div>

          <div className="pt-2 border-t border-[var(--sahay-border)] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")}
              className="sahay-btn-secondary px-3 py-1.5 text-[12px]"
            >
              Toggle {billingCycle === "monthly" ? "Yearly" : "Monthly"} View
            </button>
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="px-3 py-1.5 text-[12px] font-medium text-[var(--sahay-danger)] hover:underline"
            >
              Cancel Subscription
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 sahay-card p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">Plan Consumption</h2>
          <UsageMeter
            label="Employees Monitored"
            used={employeeUsed}
            limit={currentPlan.employeeLimit}
            unit="seats"
          />
          <UsageMeter
            label="AI HR Copilot Monthly Queries"
            used={aiUsed}
            limit={currentPlan.aiMonthlyLimit}
            unit="queries"
          />
        </section>
      </div>

      {/* Upgrade / Downgrade Cards */}
      <section className="space-y-4">
        <h2 className="text-[17px] font-semibold text-[var(--sahay-heading)]">Available Subscription Tiers</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {LAUNCH_PLANS.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              billingCycle={billingCycle}
              isCurrent={plan.id === currentPlan.id}
              ctaLabel={plan.monthlyPrice > currentPlan.monthlyPrice ? `Upgrade to ${plan.name}` : `Switch to ${plan.name}`}
              onSelect={(selected) => setPendingPlan(selected)}
            />
          ))}
        </div>
      </section>

      {/* Honest Empty States for Payment Method & Invoices */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="sahay-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[14.5px] font-semibold text-[var(--sahay-heading)]">
            <CreditCard className="w-4 h-4 text-[var(--sahay-primary)]" />
            Payment Method
          </div>
          <p className="text-[13px] text-[var(--sahay-muted)]">
            No payment method stored. Connect Stripe Customer Portal endpoints before collecting payment details.
          </p>
        </section>

        <section className="sahay-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[14.5px] font-semibold text-[var(--sahay-heading)]">
            <Receipt className="w-4 h-4 text-[var(--sahay-primary)]" />
            Billing History
          </div>
          <p className="text-[13px] text-[var(--sahay-muted)]">
            No invoices issued yet for this workspace.
          </p>
        </section>
      </div>
    </div>
  );
}
