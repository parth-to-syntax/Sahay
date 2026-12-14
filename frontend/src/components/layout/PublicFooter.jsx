import { Link } from "react-router-dom";
import { SahayLogo } from "../ui/SahayLogo";

export function PublicFooter() {
  return (
    <footer className="relative z-10 bg-[var(--sahay-surface)] border-t border-[var(--sahay-border)] text-[var(--sahay-muted)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)] flex items-center justify-center">
              <SahayLogo className="w-4 h-4" />
            </div>
            <span className="text-[15px] font-bold text-[var(--sahay-heading)]">SAHAY</span>
          </div>
          <p className="mt-3 text-[12.5px] leading-relaxed">
            Workforce Intelligence for the Modern Organization. Understand your workforce and act before issues escalate.
          </p>
        </div>

        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-heading)]">
            Product
          </h4>
          <ul className="mt-3 space-y-2 text-[13px]">
            <li><Link to="/features" className="hover:text-[var(--sahay-heading)]">Platform Features</Link></li>
            <li><Link to="/pricing" className="hover:text-[var(--sahay-heading)]">Pricing</Link></li>
            <li><Link to="/dashboard" className="hover:text-[var(--sahay-heading)]">Live Demo Workspace</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-heading)]">
            Trust &amp; Company
          </h4>
          <ul className="mt-3 space-y-2 text-[13px]">
            <li><Link to="/features#security" className="hover:text-[var(--sahay-heading)]">Security &amp; Privacy</Link></li>
            <li><Link to="/contact" className="hover:text-[var(--sahay-heading)]">Contact Us</Link></li>
            <li><Link to="/docs" className="hover:text-[var(--sahay-heading)]">Documentation</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-heading)]">
            Get Started
          </h4>
          <ul className="mt-3 space-y-2 text-[13px]">
            <li><Link to="/signup" className="hover:text-[var(--sahay-heading)]">Start Free Trial</Link></li>
            <li><Link to="/login" className="hover:text-[var(--sahay-heading)]">Sign in</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--sahay-border)] py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px]">
        <span>© {new Date().getFullYear()} SAHAY Workforce Intelligence.</span>
        <span>Built for People Operations, HRBPs, and CHROs.</span>
      </div>
    </footer>
  );
}
