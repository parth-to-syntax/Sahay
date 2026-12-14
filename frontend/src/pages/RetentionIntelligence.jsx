import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { getDashboardSummary, listEmployees } from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge, mapRiskToVariant } from "../components/ui/StatusBadge";
import { EmployeeAvatar } from "../components/ui/EmployeeAvatar";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

export function RetentionIntelligence() {
  const navigate = useNavigate();
  const { activeOrg } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({});
  const [selectedBand, setSelectedBand] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (isDemo) {
      setSummary(DEMO_SUMMARY);
      setEmployees(
        DEMO_SUMMARY.employees.map((e) => ({
          ...e,
          risk: e.riskLevel,
          riskScore: Math.max(0, 100 - Number(e.healthScore || 70)),
          sentiment: e.sentimentTrend,
        }))
      );
      setError("");
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError("");
      const [sum, emps] = await Promise.all([getDashboardSummary(), listEmployees()]);
      setSummary(sum || {});
      setEmployees(Array.isArray(emps) ? emps : []);
    } catch (err) {
      setError(err?.message || "Unable to load retention intelligence");
    } finally {
      setIsLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const out = { critical: 0, high: 0, medium: 0, low: 0 };
    employees.forEach((e) => {
      const k = String(e?.risk || "low").toLowerCase();
      if (out[k] !== undefined) out[k] += 1;
    });
    return out;
  }, [employees]);

  const filtered = useMemo(() => {
    const rows =
      selectedBand === "all"
        ? employees
        : employees.filter((e) => String(e?.risk || "").toLowerCase() === selectedBand);
    return [...rows].sort((a, b) => Number(b?.riskScore || 0) - Number(a?.riskScore || 0));
  }, [employees, selectedBand]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Retention & Engagement Intelligence"
        subtitle="Hybrid risk signals combining DistilBERT ONNX indicators, Groq context analysis, and deterministic logit scoring."
        actions={
          <button type="button" onClick={load} className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        }
      />

      <div className="rounded-xl border border-[var(--sahay-border)] bg-[var(--sahay-surface)] px-4 py-3 flex items-center gap-2.5 text-[12.5px] text-[var(--sahay-body)]">
        <ShieldCheck className="w-4 h-4 text-[var(--sahay-primary)] shrink-0" />
        <span>
          Predictive retention signals guide supportive manager check-ins and never replace human context.
        </span>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {isLoading ? (
        <SkeletonTableRows rows={5} cols={5} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard title="Critical Attention" value={String(counts.critical)} description="Score 76–100" trend={counts.critical > 0 ? "down" : "up"} />
            <MetricCard title="High Attention" value={String(counts.high)} description="Score 51–75" trend={counts.high > 0 ? "down" : "flat"} />
            <MetricCard title="Medium Monitor" value={String(counts.medium)} description="Score 26–50" trend="flat" />
            <MetricCard title="Rising 30d Movers" value={String(Number(summary?.risingRiskEmployees || 0))} description="Delta >= +15 pts" trend="flat" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["all", "critical", "high", "medium", "low"].map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => setSelectedBand(band)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium capitalize ${
                  selectedBand === band
                    ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                    : "sahay-btn-secondary"
                }`}
              >
                {band === "all" ? "All Bands" : band}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No employees in this signal band"
              description="Select another attention band or refresh employee analyses."
              actionLabel="Show all bands"
              onAction={() => setSelectedBand("all")}
            />
          ) : (
            <div className="sahay-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[var(--sahay-border)]">
                  <thead className="bg-[var(--sahay-surface-secondary)]">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Employee</th>
                      <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Signal Band</th>
                      <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Risk Index</th>
                      <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">30d Delta</th>
                      <th scope="col" className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Context Summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--sahay-border)]">
                    {filtered.map((emp) => {
                      const delta = Number(emp?.deltaRisk30d || 0);
                      return (
                        <tr
                          key={emp.id || emp.email}
                          onClick={() => emp.email && navigate(`/employees/${encodeURIComponent(emp.email)}`)}
                          className="hover:bg-[var(--sahay-accent-soft)] cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <EmployeeAvatar name={emp.name} size="sm" />
                              <div>
                                <div className="text-[13.5px] font-medium text-[var(--sahay-heading)]">{emp.name}</div>
                                <div className="text-[11.5px] text-[var(--sahay-muted)]">{emp.dept} · {emp.role}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge variant={mapRiskToVariant(emp.risk)} dot>{emp.risk || "Low"}</StatusBadge>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-[13px] font-semibold text-[var(--sahay-heading)] tabular-nums">
                            {Number.isFinite(Number(emp.riskScore)) ? `${Math.round(Number(emp.riskScore))}/100` : "--"}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-[13px] text-[var(--sahay-body)] tabular-nums">
                            {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-[12.5px] text-[var(--sahay-muted)] max-w-md truncate">
                            {emp.riskSummary || emp.sentimentEvidence || "Inspect profile for detailed source evidence."}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
