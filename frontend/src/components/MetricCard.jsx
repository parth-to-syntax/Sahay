import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { TrendIndicator } from "./ui/TrendIndicator";

export function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  trendValue,
  actionLabel,
  actionTo,
  onAction,
}) {
  return (
    <div className="sahay-card p-5 flex flex-col justify-between transition-colors hover:border-[var(--sahay-primary)]/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[var(--sahay-muted)]">{title}</p>
          <p className="mt-2 text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--sahay-heading)] leading-none tabular-nums">
            {value}
          </p>
        </div>
        {Icon && (
          <div className="p-2 rounded-lg bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] border border-[var(--sahay-primary)]/15 shrink-0">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--sahay-border)] flex items-center justify-between gap-2">
        <TrendIndicator direction={trend} value={trendValue} label={description} />
        {actionTo ? (
          <Link
            to={actionTo}
            className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[var(--sahay-primary)] hover:underline shrink-0"
          >
            {actionLabel || "View"}
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        ) : onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-0.5 text-[11.5px] font-medium text-[var(--sahay-primary)] hover:underline shrink-0"
          >
            {actionLabel || "View"}
            <ArrowUpRight className="w-3 h-3" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
