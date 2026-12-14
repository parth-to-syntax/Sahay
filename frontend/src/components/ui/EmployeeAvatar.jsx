const SIZE_CLASSES = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-14 h-14 text-lg",
  xl: "w-20 h-20 text-2xl",
};

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeeAvatar({ name = "", size = "md", className = "" }) {
  const dim = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  return (
    <div
      className={`shrink-0 rounded-full flex items-center justify-center font-semibold select-none border border-[var(--sahay-border)] bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] ${dim} ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
