import { BookOpen, LifeBuoy, Mail } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";

export function HelpDocsPage({ mode = "help" }) {
  const isDocs = mode === "docs";

  return (
    <div className="space-y-6">
      <PageHeader
        title={isDocs ? "Platform Documentation" : "Help & Support"}
        subtitle={
          isDocs
            ? "Reference guide for SAHAY modules, scoring boundaries, RAG citations, and backend connector endpoints."
            : "Guidance for troubleshooting connector syncs, demo isolation, and workspace setup."
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="sahay-card p-5 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--sahay-heading)]">
            <BookOpen className="w-4 h-4 text-[var(--sahay-primary)]" />
            RAG &amp; Meeting Brief Grounding
          </div>
          <p className="text-[13px] text-[var(--sahay-body)] leading-relaxed">
            AI HR Copilot applies metadata filtering before semantic vector retrieval so employee responses remain anchored to relevant departments and transcripts.
          </p>
        </div>

        <div className="sahay-card p-5 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--sahay-heading)]">
            <LifeBuoy className="w-4 h-4 text-[var(--sahay-primary)]" />
            Human-in-the-Loop Policy
          </div>
          <p className="text-[13px] text-[var(--sahay-body)] leading-relaxed">
            Retention and workload indicators support manager conversations and never automate employee evaluations.
          </p>
        </div>

        <div className="sahay-card p-5 space-y-2.5 md:col-span-2">
          <div className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--sahay-heading)]">
            <Mail className="w-4 h-4 text-[var(--sahay-primary)]" />
            Connector &amp; Workspace Support
          </div>
          <p className="text-[13px] text-[var(--sahay-body)] leading-relaxed">
            If your live dashboard displays a connectivity warning, verify backend Express/Lambda deployment health in Manage → Data Sources or switch cleanly to the Sample Demo Workspace in the sidebar switcher.
          </p>
        </div>
      </div>
    </div>
  );
}
