import { useState } from "react";
import { Link } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useSaas } from "../../context/SaasContext";

export function AppShell({ children }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { activeOrg } = useSaas();

  return (
    <div className="min-h-screen bg-[var(--sahay-bg)] text-[var(--sahay-body)] flex">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 lg:pl-[240px] flex flex-col min-w-0">
        <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} />

        {activeOrg?.isDemo && (
          <div className="bg-[var(--sahay-accent-soft)] border-b border-[var(--sahay-primary)]/20 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <div className="flex items-center gap-2 text-[var(--sahay-heading)]">
              <FlaskConical className="w-3.5 h-3.5 text-[var(--sahay-primary)] shrink-0" />
              <span>
                <strong>Sample Demo Workspace</strong> ({activeOrg.name}) — populated with sample organizational records, isolated from customer production tenants.
              </span>
            </div>
            <Link
              to="/integrations"
              className="font-semibold text-[var(--sahay-primary)] hover:underline"
            >
              Connect live sources →
            </Link>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
