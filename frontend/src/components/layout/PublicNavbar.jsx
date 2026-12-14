import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const PUBLIC_LINKS = [
  { name: "Features", to: "/features" },
  { name: "Pricing", to: "/pricing" },
  { name: "Security", to: "/security" },
  { name: "About", to: "/about" },
];

export function PublicNavbar() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 sahay-glass border-x-0 border-t-0 rounded-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)] flex items-center justify-center font-bold text-sm">
            S
          </div>
          <span className="text-[16px] font-bold tracking-tight text-[var(--sahay-heading)]">
            SAHAY
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Marketing navigation">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)]"
                    : "text-[var(--sahay-body)] hover:text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)]"
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
          >
            {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <Link to="/login" className="sahay-btn-secondary px-3.5 py-2">
            Sign in
          </Link>
          <Link to="/signup" className="sahay-btn-primary px-4 py-2">
            Start Free Trial
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="md:hidden p-2 rounded-lg border border-[var(--sahay-border)] text-[var(--sahay-heading)]"
        >
          {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--sahay-border)] bg-[var(--sahay-surface)] px-4 py-3 space-y-2">
          {PUBLIC_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-[14px] font-medium text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)]"
            >
              {item.name}
            </NavLink>
          ))}
          <div className="pt-2 border-t border-[var(--sahay-border)] flex flex-col gap-2">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="sahay-btn-secondary px-3.5 py-2 text-center"
            >
              Sign in
            </Link>
            <Link
              to="/signup"
              onClick={() => setMobileOpen(false)}
              className="sahay-btn-primary px-3.5 py-2 text-center"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
