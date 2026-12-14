import { CheckCircle2, Clock, ExternalLink } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

export function InsightCard({
  title,
  explanation,
  impact = "Moderate",
  impactVariant = "info",
  sources = [],
  detectedAt,
  reviewStatus = "Pending review",
  actionLabel = "Mark reviewed",
  onAction,
  secondaryLabel,
  onSecondaryAction,
}) {
  const isReviewed = reviewStatus === "Reviewed";

  return (
    <article className="sahay-card p-4 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-[14px] font-semibold text-[var(--sahay-heading)] leading-snug">{title}</h4>
          <StatusBadge variant={impactVariant}>{impact}</StatusBadge>
        </div>

        <p className="mt-1.5 text-[13px] text-[var(--sahay-body)] leading-relaxed">{explanation}</p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {sources.map((src) => (
            <span
              key={src}
              className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] text-[var(--sahay-muted)] font-medium"
            >
              {src}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-3 border-t border-[var(--sahay-border)] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <div className="flex items-center gap-3 text-[var(--sahay-muted)]">
          {detectedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {detectedAt}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isReviewed ? "text-[var(--sahay-success)]" : "text-[var(--sahay-muted)]"
            }`}
          >
            {isReviewed && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
            {reviewStatus}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {secondaryLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sahay-primary)] hover:underline"
            >
              {secondaryLabel}
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className="sahay-btn-secondary px-2.5 py-1 text-[11.5px]"
            >
              {isReviewed ? "Reopen" : actionLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
