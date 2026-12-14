import { Copy, Download, FileText } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

export function MeetingBrief({
  meeting,
  onCopyBrief,
  onExportBrief,
}) {
  if (!meeting) return null;

  const brief = meeting.brief || {};
  const summary = meeting.aiSummary || {};
  const suggestions = Array.isArray(meeting.suggestions) ? meeting.suggestions : [];

  return (
    <article className="sahay-card p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--sahay-border)]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sahay-primary)]">
            <FileText className="w-3.5 h-3.5" />
            Executive Pre-Meeting Brief
          </div>
          <h3 className="text-[17px] font-semibold text-[var(--sahay-heading)] mt-1">
            {meeting.empName} — {meeting.type || "1:1 Check-in"}
          </h3>
          <p className="text-[12px] text-[var(--sahay-muted)] mt-0.5">
            {meeting.dept || "Organization"} · {meeting.displayDate} · {meeting.time}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onCopyBrief && (
            <button
              type="button"
              onClick={onCopyBrief}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
          )}
          {onExportBrief && (
            <button
              type="button"
              onClick={onExportBrief}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
        <div className="sahay-card-muted p-3">
          <div className="text-[var(--sahay-muted)]">Health Band</div>
          <div className="mt-1 font-semibold text-[var(--sahay-heading)] capitalize">
            {brief.healthBand || "Not evaluated"}
          </div>
        </div>
        <div className="sahay-card-muted p-3">
          <div className="text-[var(--sahay-muted)]">Recommended Tone</div>
          <div className="mt-1 font-semibold text-[var(--sahay-heading)] capitalize">
            {brief.recommendedTone || "Supportive & direct"}
          </div>
        </div>
        <div className="sahay-card-muted p-3">
          <div className="text-[var(--sahay-muted)]">Relationship Context</div>
          <div className="mt-1 font-semibold text-[var(--sahay-heading)]">
            {brief.relationshipStatus || "Stable"}
          </div>
        </div>
      </div>

      <div className="space-y-4 text-[13.5px]">
        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
            1. Previous Conversation Summary
          </h4>
          <p className="mt-1 text-[var(--sahay-body)] leading-relaxed">
            {summary.topics || "No previous meeting summary recorded."}
          </p>
        </div>

        {summary.career && (
          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
              2. Changes Since Last Meeting
            </h4>
            <p className="mt-1 text-[var(--sahay-body)] leading-relaxed">{summary.career}</p>
          </div>
        )}

        {summary.concerns && (
          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
              3. Topics Requiring Sensitivity
            </h4>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {String(summary.concerns)
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
                .map((item) => (
                  <StatusBadge key={item} variant="warning">
                    {item}
                  </StatusBadge>
                ))}
            </div>
          </div>
        )}

        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
            4. Suggested Conversation Starters &amp; Follow-Ups
          </h4>
          {suggestions.length === 0 ? (
            <p className="mt-1 text-[13px] text-[var(--sahay-muted)]">No suggestions generated yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {suggestions.map((q, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-accent-soft)] px-3.5 py-2 text-[13px] text-[var(--sahay-heading)]"
                >
                  {q}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
