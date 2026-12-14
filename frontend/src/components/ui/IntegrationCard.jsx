import { RefreshCw, Settings2, Unplug } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

const STATUS_BADGE_MAP = {
  Connected: { variant: "success", dot: true },
  Disconnected: { variant: "neutral", dot: true },
  Syncing: { variant: "info", dot: true },
  "Connection error": { variant: "danger", dot: true },
  "Requires authorization": { variant: "warning", dot: true },
};

export function IntegrationCard({
  name,
  category,
  description,
  icon: Icon,
  status = "Disconnected",
  lastSync = "Never",
  recordsCount = 0,
  isSyncing = false,
  onConfigure,
  onSyncNow,
  onDisconnect,
  disabledReason,
}) {
  const badge = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.Disconnected;

  return (
    <div className="sahay-card p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)] shrink-0">
              {Icon && <Icon className="w-5 h-5" aria-hidden="true" />}
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{name}</h3>
              {category && <p className="text-[11.5px] text-[var(--sahay-muted)]">{category}</p>}
            </div>
          </div>
          <StatusBadge variant={badge.variant} dot={badge.dot}>
            {isSyncing ? "Syncing" : status}
          </StatusBadge>
        </div>

        <p className="mt-3 text-[13px] text-[var(--sahay-body)] leading-relaxed">{description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] px-3 py-2.5 text-[12px]">
          <div>
            <dt className="text-[var(--sahay-muted)]">Last sync</dt>
            <dd className="font-medium text-[var(--sahay-heading)] mt-0.5 truncate">{lastSync}</dd>
          </div>
          <div>
            <dt className="text-[var(--sahay-muted)]">Records synced</dt>
            <dd className="font-medium text-[var(--sahay-heading)] mt-0.5 tabular-nums">
              {Number(recordsCount || 0).toLocaleString()}
            </dd>
          </div>
        </dl>

        {disabledReason && (
          <p className="mt-2.5 text-[11.5px] text-[var(--sahay-muted)]">{disabledReason}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--sahay-border)]">
        <button
          type="button"
          onClick={onSyncNow}
          disabled={!onSyncNow || isSyncing}
          className="sahay-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Syncing..." : "Sync now"}
        </button>

        <button
          type="button"
          onClick={onConfigure}
          className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5"
        >
          <Settings2 className="w-3.5 h-3.5" />
          Configure
        </button>

        {status === "Connected" && onDisconnect && (
          <button
            type="button"
            onClick={onDisconnect}
            className="ml-auto inline-flex items-center gap-1 text-[12px] font-medium text-[var(--sahay-danger)] hover:underline px-2 py-1"
          >
            <Unplug className="w-3.5 h-3.5" />
            Disconnect
          </button>
        )}
      </div>
    </div>
  );
}
