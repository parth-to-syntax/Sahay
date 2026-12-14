import { AlertTriangle, ShieldCheck } from "lucide-react";
import { StatusBadge, mapRiskToVariant } from "./ui/StatusBadge";

export function DashboardAlerts({ alerts = [], onSelectEmployee }) {
  return (
    <div className="sahay-card overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--sahay-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-[var(--sahay-warning)]" aria-hidden="true" />
          <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
            Priority Attention
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sahay-muted)]">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--sahay-primary)]" />
          Human review required
        </span>
      </div>

      <div className="divide-y divide-[var(--sahay-border)]">
        {alerts.length === 0 ? (
          <div className="px-5 py-8 text-[13px] text-[var(--sahay-muted)]">
            No elevated signals detected across current employee profiles.
          </div>
        ) : (
          alerts.map((alert) => (
            <button
              key={`${alert.employeeEmail}:${alert.type}`}
              type="button"
              className="w-full text-left px-5 py-3.5 hover:bg-[var(--sahay-surface-secondary)] transition-colors"
              onClick={() => onSelectEmployee?.(alert.employee)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13.5px] font-medium text-[var(--sahay-heading)] truncate">
                      {alert.title}
                    </p>
                  </div>
                  <p className="text-[12.5px] text-[var(--sahay-muted)] mt-1">{alert.description}</p>
                  <p className="text-[11px] text-[var(--sahay-primary)] mt-1.5 font-medium">
                    Suggested action: Schedule supportive 1:1 review →
                  </p>
                </div>
                <StatusBadge variant={mapRiskToVariant(alert.severity)} dot>
                  {alert.severity}
                </StatusBadge>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
