import { Mail } from "lucide-react";
import { PublicNavbar } from "../components/layout/PublicNavbar";
import { PublicFooter } from "../components/layout/PublicFooter";
import { PublicVideoBackdrop } from "../components/layout/PublicVideoBackdrop";

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--sahay-bg)] relative">
      <PublicVideoBackdrop />
      <PublicNavbar />

      <main className="relative z-10 flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="space-y-3">
          <h1 className="text-[34px] font-bold tracking-tight text-[var(--sahay-heading)]">
            Contact Us
          </h1>
          <p className="text-[15.5px] text-[var(--sahay-muted)] leading-relaxed">
            Have questions about SAHAY, architecture walkthroughs, or product access? Reach out directly by email.
          </p>
        </div>

        <div className="sahay-glass rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[var(--sahay-accent-soft)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)] shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[12px] font-medium uppercase tracking-wider text-[var(--sahay-muted)]">
                Direct Email
              </div>
              <a
                href="mailto:parth.srivastava660@gmail.com"
                className="text-[16px] font-semibold text-[var(--sahay-heading)] hover:text-[var(--sahay-primary)] transition-colors break-all"
              >
                parth.srivastava660@gmail.com
              </a>
            </div>
          </div>

          <a
            href="mailto:parth.srivastava660@gmail.com"
            className="sahay-btn-primary px-5 py-2.5 text-center shrink-0"
          >
            Send Email
          </a>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
