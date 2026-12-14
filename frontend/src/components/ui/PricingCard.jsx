import { Check } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

export function PricingCard({
  plan,
  billingCycle = "monthly",
  ctaLabel,
  onSelect,
  isCurrent = false,
}) {
  const price = billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

  return (
    <div
      className={`sahay-card p-6 flex flex-col justify-between relative ${
        plan.recommended
          ? "border-[var(--sahay-primary)] ring-1 ring-[var(--sahay-primary)]/25"
          : ""
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)] uppercase tracking-wide">
            {plan.name}
          </h3>
          {plan.recommended && <StatusBadge variant="primary">Recommended</StatusBadge>}
          {!plan.recommended && isCurrent && <StatusBadge variant="success">Current Plan</StatusBadge>}
        </div>

        <p className="mt-2 text-[13px] text-[var(--sahay-muted)] min-h-[38px]">{plan.tagline}</p>

        <div className="mt-5 flex items-baseline gap-1.5">
          <span className="text-[34px] font-semibold tracking-tight text-[var(--sahay-heading)] tabular-nums">
            ${price}
          </span>
          <span className="text-[13px] text-[var(--sahay-muted)]">/month</span>
          {billingCycle === "yearly" && (
            <span className="ml-1 text-[11px] font-medium text-[var(--sahay-success)]">
              billed annually
            </span>
          )}
        </div>

        <ul className="mt-6 space-y-2.5 border-t border-[var(--sahay-border)] pt-5">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5 text-[13px] text-[var(--sahay-body)]">
              <Check className="w-4 h-4 text-[var(--sahay-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onSelect?.(plan)}
        disabled={isCurrent}
        className={`mt-6 w-full py-2.5 px-4 text-center ${
          plan.recommended ? "sahay-btn-primary" : "sahay-btn-secondary"
        } disabled:opacity-60 disabled:cursor-not-allowed`}
      >
        {isCurrent ? "Active Plan" : ctaLabel || `Select ${plan.name}`}
      </button>
    </div>
  );
}
