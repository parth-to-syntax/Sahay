export function UsageMeter({ label, used = 0, limit = 100, unit = "" }) {
  const safeUsed = Math.max(0, Number(used) || 0);
  const safeLimit = Math.max(1, Number(limit) || 100);
  const pct = Math.min(100, Math.round((safeUsed / safeLimit) * 100));
  const tone =
    pct >= 90
      ? "bg-[var(--sahay-danger)]"
      : pct >= 75
        ? "bg-[var(--sahay-warning)]"
        : "bg-[var(--sahay-primary)]";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[12.5px]">
        <span className="font-medium text-[var(--sahay-heading)]">{label}</span>
        <span className="text-[var(--sahay-muted)] tabular-nums">
          {safeUsed.toLocaleString()} / {safeLimit.toLocaleString()} {unit} ({pct}%)
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-[var(--sahay-surface-secondary)] overflow-hidden border border-[var(--sahay-border)]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
