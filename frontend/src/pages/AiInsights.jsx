import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Brain,
  CalendarClock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { getDashboardSummary, listEmployees, listMeetings } from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_MEETINGS, DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/MetricCard";
import { InsightCard } from "../components/ui/InsightCard";
import { SkeletonKpiGrid } from "../components/ui/SkeletonLoader";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

function asNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function getRiskWeight(risk) {
  const text = String(risk || "").toLowerCase();
  if (text === "critical") return 4;
  if (text === "high") return 3;
  if (text === "medium") return 2;
  if (text === "low") return 1;
  return 0;
}

export function AiInsights() {
  const navigate = useNavigate();
  const { activeOrg, reviewedInsights, setInsightReviewStatus, pushToast } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [activeSection, setActiveSection] = useState("all");
  const [summary, setSummary] = useState({});
  const [employees, setEmployees] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (isDemo) {
      setSummary(DEMO_SUMMARY);
      setEmployees(
        DEMO_SUMMARY.employees.map((e) => ({
          ...e,
          risk: e.riskLevel,
          sentiment: e.sentimentTrend,
          sentimentScoreRaw: e.sentimentScore,
          confidence: 0.88,
        }))
      );
      setMeetings(DEMO_MEETINGS);
      setIsLoading(false);
      setIsRefreshing(false);
      setError("");
      return;
    }
    try {
      if (silent) setIsRefreshing(true);
      else setIsLoading(true);
      setError("");

      const [summaryPayload, employeeRows, meetingRows] = await Promise.all([
        getDashboardSummary(),
        listEmployees(),
        listMeetings({ limit: 500 }),
      ]);

      setSummary(summaryPayload || {});
      setEmployees(Array.isArray(employeeRows) ? employeeRows : []);
      setMeetings(Array.isArray(meetingRows) ? meetingRows : []);
    } catch (err) {
      setError(err?.message || "Unable to load AI insights");
      setSummary({});
      setEmployees([]);
      setMeetings([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const insights = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 86400000;
    const activeMeetingEmails = new Set(
      meetings
        .filter((m) => new Date(m?.meetingAt || 0).getTime() >= sevenDaysAgo)
        .map((m) => String(m?.employeeEmail || "").toLowerCase())
        .filter(Boolean)
    );

    const orgInsights = [];
    const deptGroups = new Map();
    employees.forEach((e) => {
      const dept = e?.dept || "General";
      if (!deptGroups.has(dept)) deptGroups.set(dept, []);
      deptGroups.get(dept).push(e);
    });
    deptGroups.forEach((rows, dept) => {
      const avgHealth = Math.round(rows.reduce((s, r) => s + asNumber(r?.healthScore, 70), 0) / rows.length);
      orgInsights.push({
        id: `org-dept-${dept}`,
        category: "org",
        title: `${dept} Department Health (${avgHealth}/100)`,
        explanation: `${rows.length} monitored employee${rows.length === 1 ? "" : "s"} with aggregated communication and HRMS indicators.`,
        impact: avgHealth < 55 ? "Elevated" : "Healthy",
        impactVariant: avgHealth < 55 ? "warning" : "success",
        sources: ["BambooHR", "Sentiment Model"],
        detectedAt: "Current window",
        targetPath: "/employees",
      });
    });

    const retentionInsights = [...employees]
      .filter((e) => getRiskWeight(e?.risk) >= 2)
      .sort((a, b) => getRiskWeight(b?.risk) - getRiskWeight(a?.risk))
      .slice(0, 4)
      .map((row) => ({
        id: `ret-${row.email || row.id}`,
        category: "retention",
        title: `${row.name} — ${row.risk} attention signal`,
        explanation:
          row.riskSummary ||
          `Retention index at ${Math.round(asNumber(row.riskScore))}/100 with ${Math.round(asNumber(row.confidence, 0.85) * 100)}% model confidence.`,
        impact: row.risk === "Critical" ? "High Priority" : row.risk,
        impactVariant: row.risk === "Critical" ? "danger" : "warning",
        sources: ["Slack", "1:1 Transcripts", "HRMS"],
        detectedAt: row.updatedAt ? new Date(row.updatedAt).toLocaleDateString() : "Latest sync",
        targetPath: row.email ? `/employees/${encodeURIComponent(row.email)}` : "/employees",
      }));

    const burnoutInsights = [...employees]
      .filter((e) => asNumber(e?.deltaSentiment7d, 0) < 0 || asNumber(e?.sentimentScoreRaw, 70) < 55)
      .slice(0, 4)
      .map((row) => ({
        id: `burn-${row.email || row.id}`,
        category: "burnout",
        title: `Workload & sentiment shift: ${row.name}`,
        explanation: `Sentiment at ${Math.round(asNumber(row.sentimentScoreRaw, 0))}/100 (${asNumber(row.deltaSentiment7d).toFixed(1)} over 7d). Recommend supportive workload check-in.`,
        impact: "Investigate",
        impactVariant: "info",
        sources: ["DistilBERT-SST2", "DistilBERT-MNLI"],
        detectedAt: "7d trend",
        targetPath: row.email ? `/employees/${encodeURIComponent(row.email)}` : "/employees",
      }));

    const unreached = employees.filter((e) => !activeMeetingEmails.has(String(e?.email || "").toLowerCase()));
    const recommendations = [
      ...(unreached.length > 0
        ? [
            {
              id: "rec-coverage",
              category: "recommendations",
              title: `Schedule check-ins for ${unreached.length} uncovered employee${unreached.length === 1 ? "" : "s"}`,
              explanation: `No 1:1 or HR meeting logged in the past 7 days for ${unreached.slice(0, 3).map((u) => u.name).join(", ")}${unreached.length > 3 ? " and others" : ""}.`,
              impact: "Actionable",
              impactVariant: "primary",
              sources: ["Google Calendar", "Fireflies"],
              detectedAt: "7d coverage",
              targetPath: "/meeting-summary",
            },
          ]
        : []),
      ...retentionInsights.slice(0, 2).map((r) => ({
        ...r,
        id: `rec-${r.id}`,
        category: "recommendations",
        title: `Prepare 1:1 brief: ${r.title.split(" — ")[0]}`,
        explanation: "Generate a grounded conversation brief with open commitments before the next check-in.",
        impact: "Recommended",
        impactVariant: "primary",
        targetPath: "/meeting-summary",
      })),
    ];

    const coveragePct = employees.length > 0 ? Math.round((activeMeetingEmails.size / employees.length) * 100) : 0;

    return {
      orgInsights,
      retentionInsights,
      burnoutInsights,
      recommendations,
      coveragePct,
      criticalCount: employees.filter((r) => String(r?.risk || "").toLowerCase() === "critical").length,
    };
  }, [employees, meetings]);

  function toggleReview(id) {
    const current = reviewedInsights[id]?.status === "Reviewed" ? "Pending review" : "Reviewed";
    setInsightReviewStatus(id, current);
    pushToast({
      title: current === "Reviewed" ? "Insight marked reviewed" : "Insight reopened",
      variant: "success",
    });
  }

  const sections = [
    { key: "org", label: "A. Organizational Insights", items: insights.orgInsights },
    { key: "retention", label: "B. Retention Intelligence", items: insights.retentionInsights },
    { key: "burnout", label: "C. Burnout & Workload Signals", items: insights.burnoutInsights },
    { key: "recommendations", label: "D. AI Recommendations", items: insights.recommendations },
  ].filter((sec) => activeSection === "all" || activeSection === sec.key);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive AI Insights"
        subtitle="Cross-source organizational intelligence, retention signals, and manager recommendations."
        actions={
          <button
            type="button"
            onClick={() => loadData({ silent: true })}
            disabled={isRefreshing}
            className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Refreshing..." : "Refresh Insights"}
          </button>
        }
      />

      {error && (
        <ErrorState title="Unable to load insights" message={error} onRetry={() => loadData()} />
      )}

      {isLoading ? (
        <SkeletonKpiGrid count={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              title="Analyzed Profiles"
              value={String(employees.length)}
              description="Multi-source records"
              trend="up"
              icon={Brain}
            />
            <MetricCard
              title="Priority Reviews"
              value={String(insights.criticalCount)}
              description="Critical attention band"
              trend={insights.criticalCount > 0 ? "down" : "up"}
              icon={AlertTriangle}
              actionLabel="Retention"
              actionTo="/retention"
            />
            <MetricCard
              title="7-Day 1:1 Coverage"
              value={`${insights.coveragePct}%`}
              description="Recent meeting touchpoint"
              trend={insights.coveragePct >= 50 ? "up" : "flat"}
              icon={CalendarClock}
              actionLabel="Meetings"
              actionTo="/meeting-summary"
            />
            <MetricCard
              title="Sentiment Shifts"
              value={String(insights.burnoutInsights.length)}
              description={`${asNumber(summary?.atRiskEmployees, 0)} total elevated`}
              trend="flat"
              icon={TrendingDown}
            />
          </div>

          {/* Section Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all", label: "All Signals" },
                { key: "org", label: "Organizational" },
                { key: "retention", label: "Retention" },
                { key: "burnout", label: "Burnout & Workload" },
                { key: "recommendations", label: "Recommendations" },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setActiveSection(pill.key)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors ${
                    activeSection === pill.key
                      ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                      : "sahay-btn-secondary"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--sahay-muted)]">
              <ShieldCheck className="w-4 h-4 text-[var(--sahay-primary)]" />
              Evidence-backed signals only · Human review mandatory
            </span>
          </div>

          {employees.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No organizational insights available yet"
              description="Connect your HR and communication sources to generate evidence-backed insights."
              actionLabel="Go to Integrations"
              onAction={() => navigate("/integrations")}
            />
          ) : (
            <div className="space-y-6">
              {sections.map((section) => (
                <section key={section.key} className="space-y-3">
                  <h2 className="text-[16px] font-semibold text-[var(--sahay-heading)]">
                    {section.label}
                  </h2>
                  {section.items.length === 0 ? (
                    <div className="sahay-card p-5 text-[13px] text-[var(--sahay-muted)]">
                      No elevated signals detected in this category for the current window.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {section.items.map((item) => (
                        <InsightCard
                          key={item.id}
                          title={item.title}
                          explanation={item.explanation}
                          impact={item.impact}
                          impactVariant={item.impactVariant}
                          sources={item.sources}
                          detectedAt={item.detectedAt}
                          reviewStatus={reviewedInsights[item.id]?.status || "Pending review"}
                          onAction={() => toggleReview(item.id)}
                          secondaryLabel="Inspect"
                          onSecondaryAction={() => navigate(item.targetPath)}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
