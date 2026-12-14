import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export function TrendIndicator({ direction = "flat", value, label }) {
  const dir = direction === "up" || direction === "down" ? direction : "flat";
  const Icon = dir === "up" ? TrendingUp : dir === "down" ? TrendingDown : Minus;

  const colorClass =
    dir === "up"
      ? "text-[var(--sahay-success)]"
      : dir === "down"
        ? "text-[var(--sahay-warning)]"
        : "text-[var(--sahay-muted)]";

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {value !== undefined && value !== null && <span>{value}</span>}
      {label && <span className="text-[var(--sahay-muted)] font-normal">{label}</span>}
    </span>
  );
}
