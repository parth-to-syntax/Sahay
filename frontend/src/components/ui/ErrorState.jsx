import { AlertCircle, RefreshCw, WifiOff } from "lucide-react";

export function ErrorState({
  title = "Unable to sync live workforce data",
  message = "The API did not respond in time. You can retry the request or verify connectivity in Integrations.",
  onRetry,
  isRetrying = false,
  partialWarning = false,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`rounded-xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        partialWarning
          ? "bg-[var(--sahay-warning-bg)] border-[var(--sahay-warning)]/30 text-[var(--sahay-heading)]"
          : "bg-[var(--sahay-surface)] border-[var(--sahay-danger)]/35 text-[var(--sahay-heading)]"
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-lg shrink-0 ${
            partialWarning
              ? "bg-[var(--sahay-warning)]/15 text-[var(--sahay-warning)]"
              : "bg-[var(--sahay-danger-bg)] text-[var(--sahay-danger)]"
          }`}
        >
          {partialWarning ? <AlertCircle className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
        </div>
        <div>
          <p className="text-[13px] font-semibold text-[var(--sahay-heading)]">{title}</p>
          <p className="text-[12px] text-[var(--sahay-muted)] mt-0.5">{message}</p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`} />
          {isRetrying ? "Retrying..." : "Retry"}
        </button>
      )}
    </div>
  );
}
