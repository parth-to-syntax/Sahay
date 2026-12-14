export function PageHeader({ title, subtitle, actions, meta }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-1">
      <div className="min-w-0">
        <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-[var(--sahay-heading)] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13.5px] text-[var(--sahay-muted)] mt-1 max-w-2xl">{subtitle}</p>
        )}
        {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--sahay-muted)]">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
