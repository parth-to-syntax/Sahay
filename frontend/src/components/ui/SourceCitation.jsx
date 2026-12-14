import { FileText } from "lucide-react";

export function SourceCitation({ card, onSelect }) {
  const title = card?.employeeName || card?.employeeEmail || "Employee Source";
  const summary = card?.summary || "Source evidence available";

  return (
    <button
      type="button"
      onClick={() => onSelect?.(card)}
      className="w-full text-left rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/60 hover:border-[var(--sahay-primary)]/40 p-3 transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--sahay-heading)] truncate">
          <FileText className="w-3.5 h-3.5 text-[var(--sahay-primary)] shrink-0" />
          {title}
        </span>
        {Array.isArray(card?.chunks) && card.chunks.length > 0 && (
          <span className="text-[11px] text-[var(--sahay-muted)] shrink-0">
            {card.chunks.length} chunk{card.chunks.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <p className="mt-1 text-[12px] text-[var(--sahay-muted)] line-clamp-2">{summary}</p>
    </button>
  );
}
