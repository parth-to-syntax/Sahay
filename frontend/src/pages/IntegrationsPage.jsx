import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  FileAudio,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  BACKEND_BASE_URL,
  getBackendHealth,
  getGoogleCalendarStatus,
  getIngestionSourceCheck,
  listEmployees,
  syncBambooHrEmployees,
  syncCalendarEventsIngest,
  syncFirefliesTranscripts,
  syncLatestSignals,
} from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { IntegrationCard } from "../components/ui/IntegrationCard";
import { StatusBadge } from "../components/ui/StatusBadge";
import { ErrorState } from "../components/ui/ErrorState";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";

function ConfigureIntegrationDialog({ integration, onClose }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (integration && !dialog.open) dialog.showModal();
    if (!integration && dialog.open) dialog.close();
  }, [integration]);

  if (!integration) return <dialog ref={ref} aria-hidden="true" className="hidden" />;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      closedby="any"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(440px,calc(100vw-2rem))] p-0"
    >
      <div className="sahay-card p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-[16px] font-semibold text-[var(--sahay-heading)]">
              Configure {integration.name}
            </h2>
            <p className="text-[12.5px] text-[var(--sahay-muted)] mt-0.5">{integration.category}</p>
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

        <div className="sahay-card-muted p-4 space-y-2 text-[13px] text-[var(--sahay-body)]">
          <div className="font-semibold text-[var(--sahay-heading)]">Connection Architecture</div>
          <p>{integration.configDetails}</p>
        </div>

        {integration.oauthUrl && (
          <a
            href={integration.oauthUrl}
            target="_blank"
            rel="noreferrer"
            className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px]"
          >
            Authorize via Google OAuth <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}

        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="sahay-btn-primary px-4 py-2">
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function IntegrationsPage() {
  const { activeOrg, pushToast, markSyncedNow, lastSyncAt } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [activeTab, setActiveTab] = useState("connectors");
  const [calendarStatus, setCalendarStatus] = useState({ checked: false, connected: false, detail: "" });
  const [syncingKey, setSyncingKey] = useState("");
  const [configuring, setConfiguring] = useState(null);
  const [recordCounts, setRecordCounts] = useState({
    bamboohr: 0,
    calendar: 0,
    fireflies: 0,
    slack: 0,
  });
  const [syncLog, setSyncLog] = useState([]);

  // Pipeline health & attribution state (consolidated from Data Sources)
  const [health, setHealth] = useState(null);
  const [sourceCheck, setSourceCheck] = useState(null);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [employees, setEmployees] = useState([]);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState("");

  const addLog = useCallback((provider, status, summary) => {
    setSyncLog((prev) =>
      [
        {
          id: `${provider}-${Date.now()}`,
          provider,
          status,
          summary,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        },
        ...prev,
      ].slice(0, 12)
    );
  }, []);

  useEffect(() => {
    if (isDemo) {
      setCalendarStatus({ checked: true, connected: false, detail: "Sample Demo Workspace" });
      return;
    }
    let mounted = true;
    getGoogleCalendarStatus()
      .then((res) => {
        if (!mounted) return;
        const ok = Boolean(res?.connected || res?.configured || res?.ok);
        setCalendarStatus({
          checked: true,
          connected: ok,
          detail: res?.email || (ok ? "OAuth tokens active" : "Requires OAuth authorization"),
        });
      })
      .catch(() => {
        if (!mounted) return;
        setCalendarStatus({
          checked: true,
          connected: false,
          detail: "Backend unreachable or OAuth credentials missing",
        });
      });
    return () => {
      mounted = false;
    };
  }, [isDemo]);

  const loadPipelineHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError("");
    if (isDemo) {
      setHealth({ ok: true, mode: "Sample Demo Workspace", services: { mongo: "Sample", sqs: "Simulated" } });
      setEmployees(DEMO_SUMMARY.employees);
      setSelectedEmail(DEMO_SUMMARY.employees[0]?.email || "");
      setSourceCheck({
        employeeEmail: DEMO_SUMMARY.employees[0]?.email,
        historicalMode: true,
        sources: ["BambooHR Directory", "Google Calendar", "Fireflies Transcripts"],
      });
      setHealthLoading(false);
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
      setHealthError(err?.message || "Unable to verify backend pipeline health");
    } finally {
      setHealthLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    if (activeTab === "health") {
      loadPipelineHealth();
    }
  }, [activeTab, loadPipelineHealth]);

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

  async function runSync(key, fn, label) {
    if (isDemo) {
      pushToast({
        title: "Sample Demo Workspace",
        description: `Switch to a Live Organization in the sidebar to trigger ${label} backfill.`,
        variant: "info",
      });
      return;
    }
    try {
      setSyncingKey(key);
      const res = await fn();
      markSyncedNow();
      const count = Number(
        res?.employeesSynced || res?.synced || res?.eventsStored || res?.meetingsUpserted || res?.processed || 0
      );
      setRecordCounts((prev) => ({ ...prev, [key]: count }));
      const message = `Completed (${count} records processed).`;
      addLog(label, "Completed", message);
      pushToast({ title: `${label} synced`, description: message, variant: "success" });
    } catch (err) {
      const msg = err?.message || "Sync failed";
      addLog(label, "Failed", msg);
      pushToast({ title: `${label} sync failed`, description: msg, variant: "danger" });
    } finally {
      setSyncingKey("");
    }
  }

  const integrations = [
    {
      key: "calendar",
      name: "Google Calendar",
      category: "1:1 Schedule & Context (OAuth Supported)",
      description: "Reads upcoming 1:1 manager events via server-stored Google OAuth tokens to trigger pre-meeting briefs.",
      icon: Calendar,
      status: isDemo
        ? "Disconnected"
        : !calendarStatus.checked
          ? "Syncing"
          : calendarStatus.connected
            ? "Connected"
            : "Requires authorization",
      lastSync: calendarStatus.detail || "Pending check",
      recordsCount: recordCounts.calendar,
      onSyncNow: () =>
        runSync(
          "calendar",
          () => syncCalendarEventsIngest({ calendarId: "primary", pastDays: 1, futureDays: 14 }),
          "Google Calendar"
        ),
      oauthUrl: BACKEND_BASE_URL ? `${BACKEND_BASE_URL}/api/calendar/google/oauth/start` : "",
      configDetails:
        "Google Calendar supports frontend-initiated OAuth via GET /api/calendar/google/oauth/start once GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are configured on the backend.",
    },
    {
      key: "slack",
      name: "Slack",
      category: "Event Webhook & Signal Ingestion",
      description: "Receives debounced Slack message telemetry through the backend webhook queue into SQS workers.",
      icon: MessageSquare,
      status: isDemo ? "Disconnected" : "Requires authorization",
      lastSync: lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : "Event-driven / Backend token",
      recordsCount: recordCounts.slack,
      onSyncNow: () => runSync("slack", () => syncLatestSignals(), "Slack & Signals"),
      configDetails:
        "Slack ingestion is backend-secured: configure SLACK_BOT_TOKEN in backend env and point Slack Events to POST /webhooks/slack on the LLM/ingestion service.",
    },
    {
      key: "bamboohr",
      name: "BambooHR",
      category: "HRIS Directory (Backend API Key)",
      description: "Backfills employee roster, roles, reporting hierarchy, and department assignments into SAHAY.",
      icon: Users,
      status: isDemo ? "Disconnected" : "Requires authorization",
      lastSync: lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : "Not run this session",
      recordsCount: recordCounts.bamboohr,
      onSyncNow: () => runSync("bamboohr", () => syncBambooHrEmployees(), "BambooHR"),
      configDetails:
        "BambooHR uses backend-configured BAMBOOHR_SUBDOMAIN and BAMBOOHR_API_KEY via POST /api/intelligence/pipeline/sync-bamboohr.",
    },
    {
      key: "fireflies",
      name: "Fireflies",
      category: "Meeting Transcripts & RAG",
      description: "Indexes 1:1 transcripts into MongoDB Atlas chunks and SQS pipelines for follow-up extraction.",
      icon: FileAudio,
      status: isDemo ? "Disconnected" : "Requires authorization",
      lastSync: lastSyncAt ? new Date(lastSyncAt).toLocaleTimeString() : "Not run this session",
      recordsCount: recordCounts.fireflies,
      onSyncNow: () =>
        runSync(
          "fireflies",
          () => syncFirefliesTranscripts({ syncHrToCalendar: true, limit: 100 }),
          "Fireflies"
        ),
      configDetails:
        "Fireflies transcripts ingest into POST /api/intelligence/meetings/fireflies/sync and queue chunk embeddings downstream.",
    },
  ];

  return (
    <div className="space-y-6">
      <ConfigureIntegrationDialog integration={configuring} onClose={() => setConfiguring(null)} />

      <PageHeader
        title="Integrations & Pipeline Health"
        subtitle="Manage workplace data connectors, webhook ingestion architecture, and backend telemetry."
        actions={
          <div className="inline-flex rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface)] p-1">
            {[
              { id: "connectors", label: "Connectors & Logs" },
              { id: "health", label: "Pipeline Health & Sources" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition-colors ${
                  activeTab === t.id
                    ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                    : "text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {activeTab === "connectors" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {integrations.map((item) => (
              <IntegrationCard
                key={item.key}
                {...item}
                isSyncing={syncingKey === item.key}
                onConfigure={() => setConfiguring(item)}
              />
            ))}
          </div>

          <section className="sahay-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--sahay-heading)]">
                  Synchronization &amp; Event Log
                </h2>
                <p className="text-[12.5px] text-[var(--sahay-muted)]">
                  Session log of manual backfill actions and backend verification responses.
                </p>
              </div>
              <StatusBadge variant="neutral">{syncLog.length} events</StatusBadge>
            </div>

            {syncLog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--sahay-border)] p-4 text-[13px] text-[var(--sahay-muted)] flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                No backfill triggers run in this browser session yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--sahay-border)]">
                {syncLog.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 ${
                          entry.status === "Completed"
                            ? "text-[var(--sahay-success)]"
                            : "text-[var(--sahay-danger)]"
                        }`}
                      />
                      <span className="font-semibold text-[var(--sahay-heading)]">{entry.provider}</span>
                      <span className="text-[var(--sahay-body)] truncate">{entry.summary}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge variant={entry.status === "Completed" ? "success" : "danger"}>
                        {entry.status}
                      </StatusBadge>
                      <span className="text-[11.5px] text-[var(--sahay-muted)] tabular-nums">{entry.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={loadPipelineHealth}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-[12.5px]"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Re-check Health
            </button>
          </div>

          {healthError && (
            <ErrorState title="Backend health check failed" message={healthError} onRetry={loadPipelineHealth} />
          )}

          {healthLoading ? (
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
                  {JSON.stringify(
                    sourceCheck || { message: "Select an indexed employee to inspect ingested source coverage." },
                    null,
                    2
                  )}
                </pre>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
