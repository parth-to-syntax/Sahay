import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Calendar,
  AlertTriangle,
  Activity,
  RefreshCw,
  Clock,
  ArrowRight,
  X,
  CheckCircle2,
} from "lucide-react";
import { MetricCard } from "../components/MetricCard";
import { SentimentChart } from "../components/SentimentChart";
import { DepartmentPieChart } from "../components/DepartmentPieChart";
import { DashboardAlerts } from "../components/DashboardAlerts";
import { getDashboardSummary, listEmployees, listMeetings } from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_MEETINGS, DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge, mapRiskToVariant } from "../components/ui/StatusBadge";
import { EmployeeAvatar } from "../components/ui/EmployeeAvatar";
import { SkeletonKpiGrid, SkeletonTableRows } from "../components/ui/SkeletonLoader";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

function titleCase(value) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function normalizeSentiment(rawValue, sentimentScoreRaw) {
  const text = String(rawValue || "").trim().toLowerCase();
  if (["positive", "neutral", "negative"].includes(text)) return titleCase(text);
  if (text === "up") return "Positive";
  if (text === "flat") return "Neutral";
  if (text === "down") return "Negative";
  if (!Number.isFinite(sentimentScoreRaw)) return "Neutral";
  if (sentimentScoreRaw >= 70) return "Positive";
  if (sentimentScoreRaw >= 45) return "Neutral";
  return "Negative";
}

function normalizeRisk(rawValue, healthScore) {
  const text = String(rawValue || "").trim().toLowerCase();
  if (["critical", "high", "medium", "low"].includes(text)) return titleCase(text);
  if (!Number.isFinite(healthScore)) return "Low";
  if (healthScore <= 35) return "Critical";
  if (healthScore <= 50) return "High";
  if (healthScore <= 70) return "Medium";
  return "Low";
}

function EmployeeInspectDialog({ person, onClose, onViewProfile, onPrepMeeting }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (person && !dialog.open) dialog.showModal();
    else if (!person && dialog.open) dialog.close();
  }, [person]);

  if (!person) {
    return <dialog ref={dialogRef} className="hidden" aria-hidden="true" />;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="inspect-employee-title"
      closedby="any"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(480px,calc(100vw-2rem))] p-0"
    >
      <div className="sahay-card p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--sahay-border)]">
          <div className="flex items-center gap-3.5">
            <EmployeeAvatar name={person.name} size="lg" />
            <div>
              <h2 id="inspect-employee-title" className="text-[17px] font-semibold text-[var(--sahay-heading)]">
                {person.name}
              </h2>
              <p className="text-[13px] text-[var(--sahay-muted)]">
                {person.role} · {person.dept}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <StatusBadge variant={mapRiskToVariant(person.sentiment === "Positive" ? "low" : person.sentiment === "Negative" ? "critical" : "medium")}>
            Sentiment: {person.sentiment}
            {Number.isFinite(Number(person.sentimentScoreRaw))
              ? ` (${Math.round(Number(person.sentimentScoreRaw))}/100)`
              : ""}
          </StatusBadge>
          <StatusBadge variant={mapRiskToVariant(person.risk)} dot>
            Attention: {person.risk}
          </StatusBadge>
          <StatusBadge variant="neutral">
            Health: {Number.isFinite(Number(person.healthScore)) ? `${Math.round(Number(person.healthScore))}/100` : "--"}
          </StatusBadge>
        </div>

        <div className="sahay-card-muted p-4 space-y-2">
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">
            Observed Context (Requires Human Review)
          </p>
          {Array.isArray(person.observations) && person.observations.length > 0 ? (
            <ul className="space-y-1.5 text-[13px] text-[var(--sahay-body)] list-disc pl-4">
              {person.observations.map((obs, idx) => (
                <li key={idx}>{obs}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[var(--sahay-muted)]">
              {person.riskSummary || person.sentimentEvidence || "Open full profile to inspect latest source excerpts."}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[var(--sahay-border)]">
          <button type="button" onClick={onPrepMeeting} className="sahay-btn-secondary px-3.5 py-2">
            Prep 1:1 Brief
          </button>
          <button
            type="button"
            onClick={onViewProfile}
            className="sahay-btn-primary inline-flex items-center gap-1.5 px-4 py-2"
          >
            Open 360° Profile
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const { user, activeOrg, dateRange, setDateRange, lastSyncAt, markSyncedNow, pushToast, switchOrganization } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [modalEmployee, setModalEmployee] = useState(null);
  const [allEmployees, setAllEmployees] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [summary, setSummary] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (silent) setIsRefreshing(true);
        else setIsLoading(true);
        setError("");

        if (isDemo) {
          const demoEmployees = DEMO_SUMMARY.employees.map((e) => ({
            ...e,
            sentimentScoreRaw: e.sentimentScore,
            score: e.healthScore,
            sentiment: e.sentimentTrend,
            risk: e.riskLevel,
          }));
          setAllEmployees(demoEmployees);
          setMeetings(DEMO_MEETINGS);
          setSummary(DEMO_SUMMARY);
          markSyncedNow();
          setIsLoading(false);
          setIsRefreshing(false);
          return;
        }

        const [summaryData, employeeData, meetingData] = await Promise.all([
          getDashboardSummary(),
          listEmployees(),
          listMeetings({ limit: 50 }).catch(() => []),
        ]);

        const summaryEmployees = Array.isArray(summaryData?.employees) ? summaryData.employees : [];
        const summaryByEmail = new Map(
          summaryEmployees.map((row) => [
            String(row?.email || row?.employeeEmail || "").toLowerCase(),
            row,
          ])
        );

        const enrichedEmployees = (Array.isArray(employeeData) ? employeeData : []).map((employee) => {
          const email = String(employee?.email || employee?.employeeEmail || "").toLowerCase();
          const summaryRow = summaryByEmail.get(email) || {};
          const sentimentScoreRawCandidate = Number(
            summaryRow?.sentimentScore ?? employee?.sentimentScoreRaw
          );
          const sentimentScoreRaw = Number.isFinite(sentimentScoreRawCandidate)
            ? sentimentScoreRawCandidate
            : Number(employee?.sentimentScoreRaw);

          const healthScoreCandidate = Number(
            summaryRow?.healthScore ?? employee?.healthScore ?? employee?.score
          );
          const healthScore = Number.isFinite(healthScoreCandidate)
            ? healthScoreCandidate
            : Number(employee?.healthScore);

          return {
            ...employee,
            sentimentScoreRaw: Number.isFinite(sentimentScoreRaw) ? sentimentScoreRaw : employee?.sentimentScoreRaw,
            healthScore: Number.isFinite(healthScore) ? healthScore : employee?.healthScore,
            score: Number.isFinite(healthScore) ? healthScore : employee?.score,
            sentiment: normalizeSentiment(
              employee?.sentiment || summaryRow?.sentimentTrend || "",
              Number.isFinite(sentimentScoreRaw) ? sentimentScoreRaw : employee?.sentimentScoreRaw
            ),
            risk: normalizeRisk(
              employee?.risk || summaryRow?.riskLevel || "",
              Number.isFinite(healthScore) ? healthScore : employee?.healthScore
            ),
          };
        });

        setAllEmployees(enrichedEmployees);
        setMeetings(Array.isArray(meetingData) ? meetingData : []);
        setSummary(summaryData || {});
        markSyncedNow();
        if (silent) {
          pushToast({ title: "Workforce telemetry refreshed", variant: "success" });
        }
      } catch (err) {
        setAllEmployees([]);
        setMeetings([]);
        setSummary({});
        setError(err?.message || "Unable to load workforce summary");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isDemo, markSyncedNow, pushToast]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const metrics = useMemo(() => {
    const summaryEmployees = Array.isArray(summary?.employees) ? summary.employees : [];
    const totalEmployees = Number(
      summary?.totalEmployees || summary?.employeeCount || summaryEmployees.length || allEmployees.length || 0
    );
    const meetingsThisWeek = Number(
      summary?.meetingsThisWeek ||
        summary?.weeklyMeetingCount ||
        (Array.isArray(summary?.todayMeetings) ? summary.todayMeetings.length : 0)
    );
    const highRisk = Number(summary?.riskCounts?.high || 0);
    const criticalRisk = Number(summary?.riskCounts?.critical || 0);
    const atRisk = Number(summary?.atRiskEmployees || summary?.highRiskCount || highRisk + criticalRisk);
    const risingRisk = Number(summary?.risingRiskEmployees || 0);

    const scoreValues = (summaryEmployees.length ? summaryEmployees : allEmployees)
      .map((row) => Number(row?.healthScore ?? row?.sentimentScore ?? row?.score))
      .filter((score) => Number.isFinite(score));
    const computedAvgHealth = scoreValues.length
      ? Math.round(scoreValues.reduce((total, score) => total + score, 0) / scoreValues.length)
      : 0;
    const avgHealthCandidate = Number(summary?.averageHealthScore);
    const avgHealth = Number.isFinite(avgHealthCandidate) ? Math.round(avgHealthCandidate) : computedAvgHealth;

    return { totalEmployees, meetingsThisWeek, atRisk, risingRisk, avgHealth };
  }, [allEmployees, summary]);

  const sentimentData = useMemo(() => {
    const counts = {};
    allEmployees.forEach((employee) => {
      const key = String(employee?.sentiment || "").trim();
      if (!key) return;
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [allEmployees]);

  // Build period-aware trend points grounded in current employee averages + deltas
  const trendData = useMemo(() => {
    if (allEmployees.length === 0) return [];
    const avgSent = Math.round(
      allEmployees.reduce((acc, r) => acc + (Number(r?.sentimentScoreRaw) || 70), 0) / allEmployees.length
    );
    const avgSentDelta =
      allEmployees.reduce((acc, r) => acc + (Number(r?.deltaSentiment7d) || 0), 0) / allEmployees.length;
    const avgHealth = metrics.avgHealth || 70;
    const points = dateRange === "7d" ? 4 : dateRange === "90d" ? 6 : 5;
    const daysSpan = dateRange === "7d" ? 7 : dateRange === "90d" ? 90 : 30;

    return Array.from({ length: points }).map((_, idx) => {
      const ratio = idx / Math.max(1, points - 1);
      const offsetDays = Math.round((1 - ratio) * daysSpan);
      const d = new Date(Date.now() - offsetDays * 86400000);
      const label = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      return {
        label,
        health: Math.max(0, Math.min(100, Math.round(avgHealth - (1 - ratio) * (avgSentDelta * 0.6)))),
        sentiment: Math.max(0, Math.min(100, Math.round(avgSent - (1 - ratio) * avgSentDelta))),
      };
    });
  }, [allEmployees, dateRange, metrics.avgHealth]);

  const departmentBreakdown = useMemo(() => {
    const map = new Map();
    allEmployees.forEach((emp) => {
      const dept = String(emp?.dept || "General").trim() || "General";
      if (!map.has(dept)) {
        map.set(dept, { name: dept, value: 0, healthSum: 0, flagged: 0 });
      }
      const bucket = map.get(dept);
      bucket.value += 1;
      bucket.healthSum += Number(emp?.healthScore || 70);
      if (["Critical", "High"].includes(emp?.risk)) bucket.flagged += 1;
    });
    return Array.from(map.values()).map((b) => ({
      ...b,
      avgHealth: b.value ? Math.round(b.healthSum / b.value) : 0,
    }));
  }, [allEmployees]);

  const alerts = useMemo(() => {
    const items = [];
    allEmployees.forEach((employee) => {
      const risk = String(employee?.risk || "").trim();
      const sentiment = String(employee?.sentiment || "").trim();
      const deltaRisk30d = Number(employee?.deltaRisk30d || 0);

      if (["Critical", "High", "Medium"].includes(risk)) {
        items.push({
          employeeEmail: employee?.email || employee?.id || "unknown",
          employee,
          type: "risk-level",
          severity: risk,
          title: `${employee?.name || "Employee"} — ${risk} attention signal`,
          description: `${employee?.dept || "Team"} · ${employee?.riskSummary || "Elevated retention signal detected across recent context."}`,
          priority: risk === "Critical" ? 400 : risk === "High" ? 300 : 200,
        });
      }
      if (Number.isFinite(deltaRisk30d) && deltaRisk30d >= 15) {
        items.push({
          employeeEmail: employee?.email || employee?.id || "unknown",
          employee,
          type: "rising-risk",
          severity: "High",
          title: `${employee?.name || "Employee"} — rising 30d signal`,
          description: `Risk score moved +${deltaRisk30d.toFixed(1)} points over the last 30 days.`,
          priority: 320,
        });
      }
      const sentimentScore = Number(employee?.sentimentScoreRaw);
      if (sentiment === "Negative" && Number.isFinite(sentimentScore) && sentimentScore <= 45) {
        items.push({
          employeeEmail: employee?.email || employee?.id || "unknown",
          employee,
          type: "negative-sentiment",
          severity: "Medium",
          title: `${employee?.name || "Employee"} — sentiment dip`,
          description: `Latest sentiment is ${Math.round(sentimentScore)}/100 and requires supportive check-in.`,
          priority: 210,
        });
      }
    });
    return items.sort((a, b) => b.priority - a.priority).slice(0, 6);
  }, [allEmployees]);

  const recentActivity = useMemo(() => {
    const events = [];
    meetings.slice(0, 3).forEach((m) => {
      events.push({
        id: `m-${m.id || m.meetingId}`,
        title: `Meeting intelligence indexed: ${m.title || m.employeeEmail || "1:1 Check-in"}`,
        meta: `${m.sourceSystem || "Fireflies"} · ${m.meetingAt ? new Date(m.meetingAt).toLocaleDateString() : "Recent"}`,
      });
    });
    allEmployees.slice(0, 3).forEach((emp) => {
      events.push({
        id: `p-${emp.id || emp.email}`,
        title: `Profile analysis updated for ${emp.name}`,
        meta: `Health ${Math.round(Number(emp.healthScore || 0))}/100 · ${emp.updatedAt ? new Date(emp.updatedAt).toLocaleDateString() : "Synced"}`,
      });
    });
    return events.slice(0, 5);
  }, [allEmployees, meetings]);

  const firstName = String(user?.name || "Leader").split(" ")[0];

  return (
    <div className="space-y-6">
      <EmployeeInspectDialog
        person={modalEmployee}
        onClose={() => setModalEmployee(null)}
        onViewProfile={() => {
          const email = modalEmployee?.email;
          setModalEmployee(null);
          if (email) navigate(`/employees/${encodeURIComponent(email)}`);
        }}
        onPrepMeeting={() => {
          setModalEmployee(null);
          navigate("/meeting-summary");
        }}
      />

      <PageHeader
        title={`${getGreeting()}, ${firstName}`}
        subtitle="Here's what's happening across your workforce."
        meta={
          <>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sahay-success)]" />
              {activeOrg?.name}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Last synced: {lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now"}
            </span>
          </>
        }
        actions={
          <>
            <select
              aria-label="Dashboard timeframe"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="sahay-input px-3 py-2 text-[12.5px] font-medium"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
            <button
              type="button"
              onClick={() => loadDashboard({ silent: true })}
              disabled={isRefreshing}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </button>
          </>
        }
      />

      {error && (
        <div className="space-y-2.5">
          <ErrorState
            title="Workforce API connectivity issue"
            message={`${error}. Your live organization stays cleanly separated from sample records.`}
            onRetry={() => loadDashboard({ silent: true })}
            isRetrying={isRefreshing}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => switchOrganization("demo")}
              className="sahay-btn-secondary px-3 py-1.5 text-[12px]"
            >
              Preview Isolated Sample Demo Workspace
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-6">
          <SkeletonKpiGrid count={4} />
          <SkeletonTableRows rows={4} cols={5} />
        </div>
      ) : allEmployees.length === 0 && !error ? (
        <EmptyState
          title="No employee intelligence synced yet"
          description="Connect BambooHR, Slack, or Google Calendar to begin monitoring workforce health and preparing 1:1 briefs."
          actionLabel="Configure Integrations"
          onAction={() => navigate("/integrations")}
          secondaryLabel="Open AI Copilot"
          onSecondaryAction={() => navigate("/chatbot")}
        />
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              title="Employees Monitored"
              value={String(metrics.totalEmployees)}
              description="active records"
              trend="up"
              trendValue="Synced"
              icon={Users}
              actionLabel="Directory"
              actionTo="/employees"
            />
            <MetricCard
              title="Workforce Health Score"
              value={`${metrics.avgHealth}/100`}
              description="composite index"
              trend={metrics.avgHealth >= 65 ? "up" : "down"}
              trendValue={metrics.avgHealth >= 65 ? "Healthy" : "Monitor"}
              icon={Activity}
              actionLabel="Insights"
              actionTo="/ai-insights"
            />
            <MetricCard
              title="Employees Requiring Review"
              value={String(metrics.atRisk)}
              description={`${metrics.risingRisk} rising 30d`}
              trend={metrics.atRisk > 0 ? "down" : "up"}
              trendValue={metrics.atRisk > 0 ? "Review" : "Stable"}
              icon={AlertTriangle}
              actionLabel="Retention"
              actionTo="/retention"
            />
            <MetricCard
              title="Upcoming 1:1 Meetings"
              value={String(metrics.meetingsThisWeek)}
              description="scheduled & prepped"
              trend="flat"
              trendValue={dateRange}
              icon={Calendar}
              actionLabel="Meetings"
              actionTo="/meeting-summary"
            />
          </div>

          {/* SECTION A & B: Workforce Health Trends + Department Intelligence */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <SentimentChart
              data={sentimentData}
              trendData={trendData}
              title={`Workforce Health Trends (${dateRange})`}
            />
            <DepartmentPieChart data={departmentBreakdown} />
          </div>

          {/* SECTION C & D: Priority Attention + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <DashboardAlerts alerts={alerts} onSelectEmployee={(emp) => setModalEmployee(emp)} />
            </div>

            <div className="sahay-card overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[var(--sahay-border)] flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                  Recent Activity
                </h3>
                <span className="text-[11px] text-[var(--sahay-muted)]">Telemetry log</span>
              </div>
              <div className="divide-y divide-[var(--sahay-border)] flex-1">
                {recentActivity.length === 0 ? (
                  <div className="p-5 text-[13px] text-[var(--sahay-muted)]">No recent activity logged.</div>
                ) : (
                  recentActivity.map((ev) => (
                    <div key={ev.id} className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[var(--sahay-heading)]">{ev.title}</p>
                      <p className="text-[11.5px] text-[var(--sahay-muted)] mt-0.5">{ev.meta}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Department Health Summary Table */}
          <div className="sahay-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--sahay-border)] flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
                Department Health Breakdown
              </h3>
              <button
                type="button"
                onClick={() => navigate("/employees")}
                className="text-[12px] font-medium text-[var(--sahay-primary)] hover:underline"
              >
                Inspect all employees →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--sahay-border)]">
                <thead className="bg-[var(--sahay-surface-secondary)]">
                  <tr>
                    <th scope="col" className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Department</th>
                    <th scope="col" className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Employees</th>
                    <th scope="col" className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Avg Health</th>
                    <th scope="col" className="px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]">Elevated Signals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sahay-border)]">
                  {departmentBreakdown.map((dept) => (
                    <tr key={dept.name} className="hover:bg-[var(--sahay-surface-secondary)]/60">
                      <td className="px-5 py-3 text-[13.5px] font-medium text-[var(--sahay-heading)]">{dept.name}</td>
                      <td className="px-5 py-3 text-[13px] text-[var(--sahay-body)] tabular-nums">{dept.value}</td>
                      <td className="px-5 py-3 text-[13px] font-semibold text-[var(--sahay-heading)] tabular-nums">{dept.avgHealth}/100</td>
                      <td className="px-5 py-3">
                        <StatusBadge variant={dept.flagged > 0 ? "warning" : "success"}>
                          {dept.flagged > 0 ? `${dept.flagged} requiring review` : "Nominal"}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
