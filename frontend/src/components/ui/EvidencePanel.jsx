import { ShieldCheck } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

export function EvidencePanel({
  items = [],
  title = "Evidence & Source Signals",
  emptyText = "No verified evidence excerpts available for this record yet.",
}) {
  return (
    <section className="sahay-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{title}</h3>
          <p className="text-[12px] text-[var(--sahay-muted)] mt-0.5">
            AI observations require human judgment and must not be treated as automated performance decisions.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)] px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Human Review Required
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-[13px] text-[var(--sahay-muted)] border border-dashed border-[var(--sahay-border)] rounded-lg p-4">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={`${item.title}-${idx}`}
              className="rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/55 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[var(--sahay-heading)]">{item.title}</p>
                <div className="flex items-center gap-1.5">
                  {item.source && <StatusBadge variant="neutral">{item.source}</StatusBadge>}
                  {item.confidence !== undefined && (
                    <StatusBadge variant="info">
                      Confidence: {Math.round(Number(item.confidence) * 100)}%
                    </StatusBadge>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] text-[var(--sahay-body)] leading-relaxed">{item.detail}</p>
              {item.timestamp && (
                <p className="mt-1.5 text-[11px] text-[var(--sahay-muted)]">Observed: {item.timestamp}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
