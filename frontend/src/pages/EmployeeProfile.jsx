import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, CheckCircle2, ShieldAlert } from "lucide-react";
import {
  getEmployeeProfileByEmail,
  getEmployeeHistoryByEmail,
  listMeetings,
  refreshEmployeePipeline,
} from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_MEETINGS, DEMO_SUMMARY } from "../data/demoWorkspace";
import { HistoryTrendChart, mapHistoryRowsForChart } from "../components/HistoryTrendChart";
import { EmployeeProfileHeader } from "../components/ui/EmployeeProfileHeader";
import { EvidencePanel } from "../components/ui/EvidencePanel";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/ui/StatusBadge";
import { SkeletonKpiGrid } from "../components/ui/SkeletonLoader";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

const PROFILE_TABS = [
  { id: "overview", label: "Overview" },
  { id: "health", label: "Workforce Health" },
  { id: "sentiment", label: "Sentiment History" },
  { id: "observations", label: "Workplace Observations" },
  { id: "meetings", label: "Meeting History" },
  { id: "actions", label: "Action Items" },
  { id: "evidence", label: "Evidence & Sources" },
];

function asFiniteNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function inferSourceTag(text) {
  const value = String(text || "").toLowerCase();
  if (!value) return "Model";
  if (/(slack|message|channel|reaction|activity)/.test(value)) return "Slack";
  if (/(meeting|transcript|zoom|call|1:1)/.test(value)) return "Meeting";
  if (/(risk|retention|signal|opportunit|transfer|linkedin)/.test(value)) return "Retention Signal";
  return "HRMS / Model";
}

function buildEvidenceItems(employee, history) {
  const items = [];
  const summary = history?.summary || {};
  const recentSentimentDelta = asFiniteNumber(employee?.deltaSentiment7d, summary?.sentimentDelta ?? 0);
  const recentRiskDelta = asFiniteNumber(employee?.deltaRisk30d, summary?.riskDelta ?? 0);
  const confidence = Number.isFinite(Number(employee?.confidence)) ? Number(employee.confidence) : 0.85;

  const keyEvidence = Array.isArray(employee?.sentimentKeyEvidence)
    ? employee.sentimentKeyEvidence.map((item) => String(item || "").trim()).filter(Boolean)
    : [];
  const evidenceText = keyEvidence.join(" | ") || String(employee?.sentimentEvidence || "").trim();

  if (evidenceText) {
    items.push({
      title: `Sentiment Context (7d delta: ${recentSentimentDelta > 0 ? "+" : ""}${recentSentimentDelta.toFixed(1)})`,
      detail: evidenceText,
      source: inferSourceTag(evidenceText),
      confidence,
      timestamp: employee?.updatedAt ? new Date(employee.updatedAt).toLocaleString() : "Latest sync",
    });
  }

  if (employee?.riskSummary) {
    items.push({
      title: `Retention Signal Summary (30d delta: ${recentRiskDelta > 0 ? "+" : ""}${recentRiskDelta.toFixed(1)})`,
      detail: employee.riskSummary,
      source: inferSourceTag(employee.riskSummary),
      confidence,
      timestamp: employee?.updatedAt ? new Date(employee.updatedAt).toLocaleString() : "Latest sync",
    });
  }

  if (Array.isArray(employee?.observations)) {
    employee.observations.forEach((obs, idx) => {
      if (!String(obs || "").trim()) return;
      items.push({
        title: `Workplace Observation #${idx + 1}`,
        detail: String(obs),
        source: inferSourceTag(obs),
        confidence,
        timestamp: employee?.updatedAt ? new Date(employee.updatedAt).toLocaleString() : "Latest sync",
      });
    });
  }

  return items;
}

export function EmployeeProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeOrg, pushToast } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [activeTab, setActiveTab] = useState("overview");
  const [trendWindow, setTrendWindow] = useState("30d");
  const [employee, setEmployee] = useState(null);
  const [history, setHistory] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const decodedEmail = useMemo(() => decodeURIComponent(id || "").toLowerCase(), [id]);

  const loadProfile = useCallback(async () => {
    if (!decodedEmail) return;
    if (isDemo) {
      const match =
        DEMO_SUMMARY.employees.find((e) => e.email.toLowerCase() === decodedEmail) ||
        DEMO_SUMMARY.employees[0];
      const base = match ? {
        ...match,
        sentimentScoreRaw: match.sentimentScore,
        sentiment: match.sentimentTrend,
        risk: match.riskLevel,
        riskScore: Math.max(0, 100 - Number(match.healthScore || 70)),
        confidence: 0.87,
        sentimentKeyEvidence: [match.riskSummary],
        observations: [match.riskSummary],
        actionItems: ["Review workload allocation in next upcoming 1:1 check-in."],
      } : null;
      setEmployee(base);
      setHistory({
        summary: { sentimentDelta: base?.deltaRisk30d ? -base.deltaRisk30d : 0, riskDelta: base?.deltaRisk30d || 0 },
        points: [
          { label: "30d ago", sentimentScore: Math.min(100, (base?.sentimentScore || 70) + 6), riskScore: Math.max(0, (base?.riskScore || 30) - 6) },
          { label: "15d ago", sentimentScore: Math.min(100, (base?.sentimentScore || 70) + 2), riskScore: Math.max(0, (base?.riskScore || 30) - 2) },
          { label: "Today", sentimentScore: base?.sentimentScore || 70, riskScore: base?.riskScore || 30 },
        ],
      });
      setMeetings(DEMO_MEETINGS.filter((m) => m.employeeEmail.toLowerCase() === decodedEmail));
      setIsLoading(false);
      setError("");
      return;
    }
    try {
      setIsLoading(true);
      setError("");
      const limit = trendWindow === "90d" ? 90 : trendWindow === "60d" ? 60 : 30;
      const [profileData, historyData, meetingRows] = await Promise.all([
        getEmployeeProfileByEmail(decodedEmail),
        getEmployeeHistoryByEmail(decodedEmail, limit).catch(() => null),
        listMeetings({ employeeEmail: decodedEmail, limit: 50 }).catch(() => []),
      ]);
      setEmployee(profileData);
      setHistory(historyData);
      setMeetings(Array.isArray(meetingRows) ? meetingRows : []);
    } catch (err) {
      setError(err?.message || "Unable to load employee profile");
      setEmployee(null);
    } finally {
      setIsLoading(false);
    }
  }, [decodedEmail, isDemo, trendWindow]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function handleRefresh() {
    if (!decodedEmail || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await refreshEmployeePipeline(decodedEmail, "profile-manual-refresh");
      pushToast({ title: "Re-analysis queued", description: decodedEmail, variant: "info" });
      await loadProfile();
    } catch (err) {
      pushToast({ title: "Refresh failed", description: err?.message, variant: "danger" });
    } finally {
      setIsRefreshing(false);
    }
  }

  const evidenceItems = useMemo(() => (employee ? buildEvidenceItems(employee, history) : []), [employee, history]);

  const sentimentTrendData = useMemo(
    () =>
      mapHistoryRowsForChart(
        (history?.sentimentHistory || []).map((row) => ({
          analyzedAt: row?.analyzedAt || row?.createdAt || "",
          score: Number(row?.score),
          smoothedScore: Number(row?.smoothedScore),
        }))
      ),
    [history]
  );

  const riskTrendData = useMemo(
    () =>
      mapHistoryRowsForChart(
        (history?.riskHistory || []).map((row) => ({
          analyzedAt: row?.analyzedAt || row?.createdAt || "",
          score: Number(row?.score),
        }))
      ),
    [history]
  );

  if (isLoading) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => navigate("/employees")}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Employees
        </button>
        <SkeletonKpiGrid count={3} />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => navigate("/employees")}
          className="inline-flex items-center gap-1.5 text-[13px] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Employees
        </button>
        {error ? (
          <ErrorState title="Profile unavailable" message={error} onRetry={loadProfile} />
        ) : (
          <EmptyState
            title="Employee profile not found"
            description="This employee record has not been synchronized or analyzed yet."
            actionLabel="Return to directory"
            onAction={() => navigate("/employees")}
          />
        )}
      </div>
    );
  }

  const healthVal = Number.isFinite(Number(employee.healthScore)) ? Math.round(Number(employee.healthScore)) : 0;
  const sentVal = Number.isFinite(Number(employee.sentimentScoreRaw)) ? Math.round(Number(employee.sentimentScoreRaw)) : 0;
  const riskVal = Number.isFinite(Number(employee.riskScore)) ? Math.round(Number(employee.riskScore)) : 0;
  const confPct = Number.isFinite(Number(employee.confidence)) ? Math.round(Number(employee.confidence) * 100) : 85;

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => navigate("/employees")}
        className="inline-flex items-center gap-1.5 text-[13px] text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Employees
      </button>

      <EmployeeProfileHeader employee={employee} onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      {/* Human-in-the-loop Notice */}
      <div className="rounded-xl border border-[var(--sahay-border)] bg-[var(--sahay-surface)] px-4 py-3 flex items-start gap-3 text-[12.5px] text-[var(--sahay-body)]">
        <ShieldAlert className="w-4 h-4 text-[var(--sahay-primary)] shrink-0 mt-0.5" />
        <span>
          <strong>Advisory Signal Policy:</strong> Scores and retention indicators reflect directional patterns in integrated workplace data, not objective evaluations of individual intent. Human review is mandatory before any people decision.
        </span>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--sahay-border)] pb-1">
        {PROFILE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-2 rounded-lg text-[13px] whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? "bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] font-semibold"
                : "text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)] hover:bg-[var(--sahay-surface-secondary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {(activeTab === "overview" || activeTab === "health") && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MetricCard
              title="Workforce Health Index"
              value={`${healthVal}/100`}
              description={`Band: ${healthVal >= 65 ? "Healthy" : healthVal >= 45 ? "Monitor" : "Priority"}`}
              trend={healthVal >= 65 ? "up" : "down"}
              trendValue={`${sentVal}/100 sent`}
            />
            <MetricCard
              title="Retention Attention Signal"
              value={`${employee.riskLevel || employee.risk || "Low"} (${riskVal})`}
              description="30d weighted signal"
              trend={riskVal >= 50 ? "down" : "up"}
              trendValue={`${Number(employee.deltaRisk30d || 0) >= 0 ? "+" : ""}${Number(employee.deltaRisk30d || 0).toFixed(1)}`}
            />
            <MetricCard
              title="Model Confidence"
              value={`${confPct}%`}
              description={`${employee.totalMeetings || meetings.length} meetings tracked`}
              trend="flat"
              trendValue={employee.scoringVersion || "hybrid-v1"}
            />
          </div>

          <div className="sahay-card p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
              Weighted Component Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ["Sentiment (30%)", employee?.contributors?.sentiment],
                ["Retention Safety (40%)", employee?.contributors?.retentionSafety],
                ["Engagement (20%)", employee?.contributors?.engagement],
                ["HRMS Stability (10%)", employee?.contributors?.hrms],
              ].map(([label, val]) => (
                <div key={label} className="sahay-card-muted p-3.5">
                  <div className="text-[12px] text-[var(--sahay-muted)]">{label}</div>
                  <div className="mt-1 text-[18px] font-semibold text-[var(--sahay-heading)] tabular-nums">
                    {Number.isFinite(Number(val)) ? Number(val).toFixed(1) : "--"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {activeTab === "overview" && <EvidencePanel items={evidenceItems} />}
        </div>
      )}

      {activeTab === "sentiment" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
              Historical Sentiment &amp; Signal Trends
            </h3>
            <div className="inline-flex rounded-lg border border-[var(--sahay-border)] p-0.5 bg-[var(--sahay-surface-secondary)]">
              {["30d", "60d", "90d"].map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setTrendWindow(win)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                    trendWindow === win
                      ? "bg-[var(--sahay-surface)] text-[var(--sahay-heading)]"
                      : "text-[var(--sahay-muted)]"
                  }`}
                >
                  {win}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <HistoryTrendChart
              title={`Sentiment Trend (${trendWindow})`}
              data={sentimentTrendData}
              lines={[
                { key: "score", label: "Raw Sentiment", color: "#2563eb" },
                { key: "smoothedScore", label: "EMA Smoothed", color: "#0ea5e9" },
              ]}
              emptyText="No historical sentiment snapshots recorded for this window."
            />
            <HistoryTrendChart
              title={`Retention Signal Trend (${trendWindow})`}
              data={riskTrendData}
              lines={[{ key: "score", label: "Risk Signal", color: "#d97706" }]}
              emptyText="No historical risk snapshots recorded for this window."
            />
          </div>
        </div>
      )}

      {(activeTab === "observations" || activeTab === "evidence") && (
        <EvidencePanel
          items={evidenceItems}
          title={activeTab === "observations" ? "Workplace Observations" : "Evidence & Source Telemetry"}
        />
      )}

      {activeTab === "meetings" && (
        <div className="sahay-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--sahay-border)] flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">Meeting History</h3>
            <button
              type="button"
              onClick={() => navigate("/meeting-summary")}
              className="text-[12.5px] font-medium text-[var(--sahay-primary)] hover:underline"
            >
              Open Meeting Intelligence →
            </button>
          </div>
          {meetings.length === 0 ? (
            <div className="p-6 text-[13px] text-[var(--sahay-muted)]">
              No meetings recorded for this employee yet.
            </div>
          ) : (
            <div className="divide-y divide-[var(--sahay-border)]">
              {meetings.map((m) => (
                <div key={m.id || m.meetingId} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[var(--sahay-primary)]" />
                      <span className="text-[13.5px] font-semibold text-[var(--sahay-heading)]">
                        {m.title || m.type || "1:1 Meeting"}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[var(--sahay-body)] mt-1">
                      {m.summary || m.aiSummary?.topics || "Transcript indexed for review."}
                    </p>
                  </div>
                  <StatusBadge variant="neutral">
                    {m.meetingAt ? new Date(m.meetingAt).toLocaleDateString() : "Synced"}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "actions" && (
        <div className="sahay-card p-5 space-y-3">
          <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
            Recommended Human Follow-Up Actions
          </h3>
          <div className="space-y-2.5">
            {[
              "Schedule a supportive 1:1 check-in focused on workload balance and role clarity.",
              "Verify open commitments from recent meeting summaries before the next cycle.",
              "Cross-check Slack/meeting context directly in Meeting Intelligence before taking action.",
            ].map((step, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 p-3 rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/50 text-[13px] text-[var(--sahay-body)]"
              >
                <CheckCircle2 className="w-4 h-4 text-[var(--sahay-primary)] shrink-0 mt-0.5" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
