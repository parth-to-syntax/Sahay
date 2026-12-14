import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { getDashboardSummary, listEmployees, listMeetings } from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_MEETINGS, DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";

function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const { activeOrg, pushToast } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [employees, setEmployees] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [summary, setSummary] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError("");
      if (isDemo) {
        setSummary(DEMO_SUMMARY);
        setEmployees(DEMO_SUMMARY.employees);
        setMeetings(DEMO_MEETINGS);
        setIsLoading(false);
        return;
      }
      try {
        const [s, e, m] = await Promise.all([
          getDashboardSummary(),
          listEmployees(),
          listMeetings({ limit: 50 }).catch(() => []),
        ]);
        setSummary(s || {});
        setEmployees(Array.isArray(e) ? e : []);
        setMeetings(Array.isArray(m) ? m : []);
      } catch (err) {
        setError(err?.message || "Unable to compile export datasets");
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [isDemo]);

  function exportEmployeesCsv() {
    const header = ["Name", "Email", "Role", "Department", "HealthScore", "RiskLevel", "Sentiment"];
    const rows = employees.map((e) => [
      JSON.stringify(e.name || ""),
      JSON.stringify(e.email || ""),
      JSON.stringify(e.role || ""),
      JSON.stringify(e.dept || ""),
      Number(e.healthScore ?? e.score ?? 0),
      JSON.stringify(e.risk || e.riskLevel || ""),
      JSON.stringify(e.sentiment || e.sentimentTrend || ""),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadBlob("sahay-workforce-report.csv", csv, "text/csv;charset=utf-8;");
    pushToast({ title: "Workforce CSV exported", variant: "success" });
  }

  function exportExecutiveJson() {
    downloadBlob(
      "sahay-executive-snapshot.json",
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          organization: activeOrg?.name,
          isDemo,
          summary,
          employeeCount: employees.length,
          meetingCount: meetings.length,
        },
        null,
        2
      ),
      "application/json"
    );
    pushToast({ title: "Executive JSON snapshot exported", variant: "success" });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Executive Exports"
        subtitle="Generate audit-ready workforce snapshots and CSV tables directly from synchronized data."
      />

      {error && <ErrorState title="Unable to load live report data" message={error} />}

      {isLoading ? (
        <SkeletonTableRows rows={3} cols={3} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="sahay-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                    Workforce Health Roster (CSV)
                  </h2>
                  <p className="text-[12.5px] text-[var(--sahay-muted)]">
                    {employees.length} employee rows with health score, sentiment, and attention band.
                  </p>
                </div>
              </div>
              <StatusBadge variant="neutral">CSV</StatusBadge>
            </div>
            <button
              type="button"
              onClick={exportEmployeesCsv}
              disabled={!employees.length}
              className="sahay-btn-primary inline-flex items-center gap-1.5 px-4 py-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" /> Download CSV
            </button>
          </div>

          <div className="sahay-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] flex items-center justify-center text-[var(--sahay-primary)]">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                    Executive Summary Snapshot (JSON)
                  </h2>
                  <p className="text-[12.5px] text-[var(--sahay-muted)]">
                    Aggregated telemetry counts, meeting index count ({meetings.length}), and workspace metadata.
                  </p>
                </div>
              </div>
              <StatusBadge variant="neutral">JSON</StatusBadge>
            </div>
            <button
              type="button"
              onClick={exportExecutiveJson}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-4 py-2"
            >
              <Download className="w-4 h-4" /> Download JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
