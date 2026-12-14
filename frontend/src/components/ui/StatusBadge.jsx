const VARIANT_STYLES = {
  success: "bg-[var(--sahay-success-bg)] text-[var(--sahay-success)] border-transparent",
  warning: "bg-[var(--sahay-warning-bg)] text-[var(--sahay-warning)] border-transparent",
  danger: "bg-[var(--sahay-danger-bg)] text-[var(--sahay-danger)] border-transparent",
  info: "bg-[var(--sahay-info-bg)] text-[var(--sahay-info)] border-transparent",
  primary: "bg-[var(--sahay-primary-light)] text-[var(--sahay-primary)] border-transparent",
  neutral:
    "bg-[var(--sahay-surface-secondary)] text-[var(--sahay-muted)] border border-[var(--sahay-border)]",
};

export function mapRiskToVariant(risk) {
  const norm = String(risk || "").trim().toLowerCase();
  if (norm === "critical") return "danger";
  if (norm === "high") return "warning";
  if (norm === "medium") return "info";
  if (norm === "low" || norm === "thriving" || norm === "healthy") return "success";
  return "neutral";
}

export function StatusBadge({ children, variant = "neutral", dot = false, className = "" }) {
  const tone = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold leading-5 whitespace-nowrap ${tone} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
