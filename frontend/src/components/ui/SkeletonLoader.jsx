export function SkeletonBlock({ className = "h-4 w-full" }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[var(--sahay-surface-secondary)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonKpiGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="sahay-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="h-8 w-8 rounded-lg" />
          </div>
          <SkeletonBlock className="h-8 w-20" />
          <SkeletonBlock className="h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, cols = 6 }) {
  return (
    <div className="sahay-card overflow-hidden" aria-busy="true">
      <div className="p-4 border-b border-[var(--sahay-border)] flex justify-between">
        <SkeletonBlock className="h-4 w-44" />
        <SkeletonBlock className="h-4 w-24" />
      </div>
      <div className="divide-y divide-[var(--sahay-border)]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, cIdx) => (
              <SkeletonBlock key={cIdx} className="h-4 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
