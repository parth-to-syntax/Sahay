import { Inbox } from "lucide-react";

export function EmptyState({
  icon = Inbox,
  title = "No records found",
  description = "Connect a data source or adjust your active filters to view records here.",
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  className = "",
}) {
  const IconComponent = icon;
  return (
    <div
      className={`sahay-card px-6 py-10 text-center flex flex-col items-center justify-center ${className}`}
    >
      <div className="w-10 h-10 rounded-xl bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-muted)] mb-3">
        <IconComponent className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{title}</h3>
      <p className="text-[13px] text-[var(--sahay-muted)] max-w-md mt-1">{description}</p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button type="button" onClick={onAction} className="sahay-btn-primary px-4 py-2">
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <button type="button" onClick={onSecondaryAction} className="sahay-btn-secondary px-4 py-2">
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
