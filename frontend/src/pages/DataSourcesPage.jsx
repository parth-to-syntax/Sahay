import { useCallback, useEffect, useState } from "react";
import { Database, RefreshCw, ShieldCheck } from "lucide-react";
import { getBackendHealth, getIngestionSourceCheck, listEmployees } from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";

export function DataSourcesPage() {
  const { activeOrg, pushToast } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [health, setHealth] = useState(null);
  const [sourceCheck, setSourceCheck] = useState(null);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSources = useCallback(async () => {
    setIsLoading(true);
    setError("");
    if (isDemo) {
      setHealth({ ok: true, mode: "Sample Demo Workspace", services: { mongo: "Sample", sqs: "Simulated" } });
      setEmployees(DEMO_SUMMARY.employees);
      setSelectedEmail(DEMO_SUMMARY.employees[0]?.email || "");
      setSourceCheck({
        employeeEmail: DEMO_SUMMARY.employees[0]?.email,
        historicalMode: true,
        sources: ["BambooHR Directory", "Google Calendar", "Fireflies Transcripts"],
      });
      setIsLoading(false);
      return;
    }

    try {
      const [h, emps] = await Promise.all([getBackendHealth(), listEmployees().catch(() => [])]);
      setHealth(h);
      setEmployees(Array.isArray(emps) ? emps : []);
      const firstEmail = emps?.[0]?.email || "";
      setSelectedEmail(firstEmail);
      if (firstEmail) {
        const check = await getIngestionSourceCheck(firstEmail, true).catch(() => null);
        setSourceCheck(check);
      }
    } catch (err) {
      setError(err?.message || "Unable to verify backend data sources");
    } finally {
      setIsLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  async function inspectEmployeeSources(email) {
    setSelectedEmail(email);
    if (isDemo || !email) return;
    try {
      const res = await getIngestionSourceCheck(email, true);
      setSourceCheck(res);
      pushToast({ title: `Checked sources for ${email}`, variant: "success" });
    } catch (err) {
      pushToast({ title: "Source check failed", description: err?.message, variant: "danger" });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Sources & Pipeline Telemetry"
        subtitle="Inspect API health, vector index readiness, and per-employee source attribution."
        actions={
          <button
            type="button"
            onClick={loadSources}
            className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-check Health
          </button>
        }
      />

      {error && <ErrorState title="Backend health check failed" message={error} onRetry={loadSources} />}

      {isLoading ? (
        <SkeletonTableRows rows={4} cols={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="sahay-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[var(--sahay-primary)]" />
                <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                  Pipeline &amp; Infrastructure Status
                </h2>
              </div>
              <StatusBadge variant={health ? "success" : "danger"} dot>
                {health ? "Reachable" : "Unavailable"}
              </StatusBadge>
            </div>
            <pre className="rounded-lg bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] p-3.5 text-[12px] text-[var(--sahay-body)] overflow-x-auto">
              {JSON.stringify(health || { status: "Unavailable" }, null, 2)}
            </pre>
          </section>

          <section className="sahay-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--sahay-primary)]" />
                <h2 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                  Source Attribution Probe
                </h2>
              </div>
              <select
                value={selectedEmail}
                onChange={(e) => inspectEmployeeSources(e.target.value)}
                className="sahay-input px-2.5 py-1.5 text-[12px] max-w-[220px]"
                aria-label="Select employee for source check"
              >
                {employees.map((e) => (
                  <option key={e.email} value={e.email}>
                    {e.name || e.email}
                  </option>
                ))}
              </select>
            </div>
            <pre className="rounded-lg bg-[var(--sahay-surface-secondary)] border border-[var(--sahay-border)] p-3.5 text-[12px] text-[var(--sahay-body)] overflow-x-auto">
              {JSON.stringify(sourceCheck || { message: "Select an indexed employee to inspect ingested source coverage." }, null, 2)}
            </pre>
          </section>
        </div>
      )}
    </div>
  );
}
