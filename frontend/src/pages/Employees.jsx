import { useCallback, useEffect, useMemo, useState } from "react";
import { LayoutGrid, List, RefreshCw, Search, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  listEmployees,
  refreshEmployeePipeline,
  syncBambooHrEmployees,
  syncLatestSignals,
} from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_SUMMARY } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { EmployeeTable } from "../components/ui/EmployeeTable";
import { EmployeeAvatar } from "../components/ui/EmployeeAvatar";
import { StatusBadge, mapRiskToVariant } from "../components/ui/StatusBadge";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

const REFRESH_POLL_INTERVAL_MS = 2500;
const REFRESH_POLL_MAX_ATTEMPTS = 12;
const PAGE_SIZE = 10;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toTime(value) {
  const timestamp = new Date(value || "").getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function buildRefreshFingerprint(person) {
  return [
    String(person?.updatedAt || ""),
    String(person?.lastMeeting || ""),
    String(person?.totalMeetings || 0),
    String(person?.risk || ""),
    String(person?.sentiment || ""),
    String(Math.round(Number(person?.sentimentScoreRaw || 0))),
    String(Math.round(Number(person?.healthScore || 0))),
  ].join("|");
}

function hasEmployeeRefreshed(before, after) {
  if (!after) return false;
  if (toTime(after?.updatedAt) > toTime(before?.updatedAt)) return true;
  return buildRefreshFingerprint(before) !== buildRefreshFingerprint(after);
}

export function Employees() {
  const navigate = useNavigate();
  const { activeOrg, pushToast, markSyncedNow } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [healthFilter, setHealthFilter] = useState("all");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(1);

  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshingByEmail, setRefreshingByEmail] = useState({});
  const [refreshStatusByEmail, setRefreshStatusByEmail] = useState({});
  const [isBulkSyncing, setIsBulkSyncing] = useState(false);
  const [isSignalSyncing, setIsSignalSyncing] = useState(false);

  const loadEmployees = useCallback(async ({ withLoader = true } = {}) => {
    if (isDemo) {
      if (withLoader) setIsLoading(true);
      setEmployees(
        DEMO_SUMMARY.employees.map((e) => ({
          ...e,
          sentimentScoreRaw: e.sentimentScore,
          score: e.healthScore,
          sentiment: e.sentimentTrend,
          risk: e.riskLevel,
          riskScore: Math.max(0, 100 - Number(e.healthScore || 70)),
          confidence: 0.88,
        }))
      );
      setError("");
      if (withLoader) setIsLoading(false);
      return;
    }
    try {
      if (withLoader) setIsLoading(true);
      const data = await listEmployees();
      setEmployees(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setEmployees([]);
      setError(err?.message || "Unable to load live employee data");
    } finally {
      if (withLoader) setIsLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const setRefreshStatus = useCallback((email, status) => {
    setRefreshStatusByEmail((prev) => ({ ...prev, [email]: status }));
  }, []);

  async function pollEmployeeRefresh(email, beforeSnapshot) {
    for (let attempt = 0; attempt < REFRESH_POLL_MAX_ATTEMPTS; attempt += 1) {
      await sleep(REFRESH_POLL_INTERVAL_MS);
      const rows = await listEmployees();
      setEmployees(rows);
      const latest = rows.find((item) => String(item?.email || "").toLowerCase() === email);
      if (hasEmployeeRefreshed(beforeSnapshot, latest)) {
        return { updated: true, latest };
      }
    }
    return { updated: false, latest: null };
  }

  async function handleRefreshEmployee(person) {
    const email = String(person?.email || "").toLowerCase();
    if (!email || refreshingByEmail[email]) return;

    const baseline = employees.find((item) => String(item?.email || "").toLowerCase() === email) || person;
    setError("");
    setRefreshingByEmail((prev) => ({ ...prev, [email]: true }));
    setRefreshStatus(email, "starting");
    pushToast({ title: `Queued analysis for ${person.name || email}`, variant: "info" });

    try {
      await refreshEmployeePipeline(email, "manual-refresh");
      setRefreshStatus(email, "polling");
      const pollResult = await pollEmployeeRefresh(email, baseline);
      if (pollResult.updated) {
        setRefreshStatus(email, "updated");
        markSyncedNow();
        pushToast({ title: `Analysis updated for ${person.name || email}`, variant: "success" });
      } else {
        setRefreshStatus(email, "queued");
        pushToast({ title: "Refresh queued in background", description: email, variant: "info" });
      }
    } catch (err) {
      setRefreshStatus(email, "error");
      pushToast({ title: "Refresh failed", description: err?.message, variant: "danger" });
    } finally {
      setRefreshingByEmail((prev) => ({ ...prev, [email]: false }));
      setTimeout(() => {
        setRefreshStatusByEmail((prev) => {
          const next = { ...prev };
          delete next[email];
          return next;
        });
      }, 3500);
    }
  }

  function getRefreshButtonLabel(email) {
    const status = refreshStatusByEmail[email];
    if (status === "starting") return "Starting...";
    if (status === "polling") return "Checking...";
    if (status === "updated") return "Updated";
    if (status === "queued") return "Queued";
    if (status === "error") return "Retry";
    return "Refresh";
  }

  async function handleSyncAllBambooHr() {
    if (isBulkSyncing) return;
    setError("");
    setIsBulkSyncing(true);
    try {
      const result = await syncBambooHrEmployees({ runPipeline: false, continueOnError: true });
      const total = Number(result?.totalCandidates || 0);
      const accepted = Number(result?.acceptedCount || 0);
      pushToast({
        title: "BambooHR sync complete",
        description: `${accepted}/${total} employee records updated.`,
        variant: "success",
      });
      markSyncedNow();
      await loadEmployees({ withLoader: false });
    } catch (err) {
      pushToast({ title: "BambooHR sync failed", description: err?.message, variant: "danger" });
    } finally {
      setIsBulkSyncing(false);
    }
  }

  async function handleSyncLatestSignals() {
    if (isSignalSyncing) return;
    setError("");
    setIsSignalSyncing(true);
    try {
      const result = await syncLatestSignals({ runPipeline: false, transcriptLimit: 25 });
      pushToast({
        title: "Signals synced",
        description: `${Number(result?.fireflies?.transcriptsSeen || 0)} transcripts, ${Number(result?.slackMessages?.messagesSeen || 0)} Slack messages.`,
        variant: "success",
      });
      markSyncedNow();
      await loadEmployees({ withLoader: false });
    } catch (err) {
      pushToast({ title: "Signal sync failed", description: err?.message, variant: "danger" });
    } finally {
      setIsSignalSyncing(false);
    }
  }

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => String(e?.dept || "").trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [employees]);

  const filteredAndSorted = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = employees.filter((emp) => {
      const matchesSearch =
        !term ||
        String(emp?.name || "").toLowerCase().includes(term) ||
        String(emp?.dept || "").toLowerCase().includes(term) ||
        String(emp?.role || "").toLowerCase().includes(term) ||
        String(emp?.email || "").toLowerCase().includes(term);

      const matchesDept = deptFilter === "all" || emp?.dept === deptFilter;

      const health = Number(emp?.healthScore ?? emp?.score ?? 0);
      const matchesHealth =
        healthFilter === "all" ||
        (healthFilter === "attention" && ["Critical", "High"].includes(emp?.risk)) ||
        (healthFilter === "monitor" && health >= 41 && health <= 65) ||
        (healthFilter === "healthy" && health > 65);

      return matchesSearch && matchesDept && matchesHealth;
    });

    const dir = sortDir === "desc" ? -1 : 1;
    return [...list].sort((a, b) => {
      if (sortKey === "healthScore") {
        return (Number(a?.healthScore || 0) - Number(b?.healthScore || 0)) * dir;
      }
      return String(a?.[sortKey] || "").localeCompare(String(b?.[sortKey] || "")) * dir;
    });
  }, [employees, search, deptFilter, healthFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employee Intelligence Directory"
        subtitle="Monitor workforce health, engagement signals, and profile freshness across departments."
        actions={
          <>
            <button
              type="button"
              onClick={handleSyncAllBambooHr}
              disabled={isBulkSyncing}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBulkSyncing ? "animate-spin" : ""}`} />
              {isBulkSyncing ? "Syncing BambooHR..." : "Sync BambooHR"}
            </button>
            <button
              type="button"
              onClick={handleSyncLatestSignals}
              disabled={isSignalSyncing}
              className="sahay-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSignalSyncing ? "animate-spin" : ""}`} />
              {isSignalSyncing ? "Syncing Signals..." : "Sync Latest Signals"}
            </button>
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="sahay-card p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-[var(--sahay-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, role, department..."
              className="sahay-input w-full pl-9 pr-3 py-2"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="sahay-input px-3 py-2"
          >
            <option value="all">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by workforce health"
            value={healthFilter}
            onChange={(e) => {
              setHealthFilter(e.target.value);
              setPage(1);
            }}
            className="sahay-input px-3 py-2"
          >
            <option value="all">All health states</option>
            <option value="attention">Requires Review (Critical/High)</option>
            <option value="monitor">Monitor (41–65)</option>
            <option value="healthy">Healthy (&gt;65)</option>
          </select>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2">
          <span className="text-[12px] text-[var(--sahay-muted)] tabular-nums">
            {filteredAndSorted.length} employee{filteredAndSorted.length === 1 ? "" : "s"}
          </span>
          <div className="inline-flex rounded-lg border border-[var(--sahay-border)] p-0.5 bg-[var(--sahay-surface-secondary)]">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`p-1.5 rounded-md ${
                viewMode === "table"
                  ? "bg-[var(--sahay-surface)] text-[var(--sahay-heading)] shadow-xs"
                  : "text-[var(--sahay-muted)]"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`p-1.5 rounded-md ${
                viewMode === "grid"
                  ? "bg-[var(--sahay-surface)] text-[var(--sahay-heading)] shadow-xs"
                  : "text-[var(--sahay-muted)]"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <ErrorState
          title="Unable to load employee directory"
          message={error}
          onRetry={() => loadEmployees()}
        />
      )}

      {isLoading ? (
        <SkeletonTableRows rows={6} cols={6} />
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No employees match these filters"
          description="Try clearing your search or department filters, or sync your BambooHR directory."
          actionLabel="Reset filters"
          onAction={() => {
            setSearch("");
            setDeptFilter("all");
            setHealthFilter("all");
          }}
        />
      ) : viewMode === "table" ? (
        <EmployeeTable
          employees={paginated}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          onSelectEmployee={(person) => navigate(`/employees/${encodeURIComponent(person.email)}`)}
          onRefreshEmployee={handleRefreshEmployee}
          refreshingByEmail={refreshingByEmail}
          getRefreshLabel={getRefreshButtonLabel}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paginated.map((person) => {
            const email = String(person?.email || "").toLowerCase();
            return (
              <div
                key={person.id || email}
                onClick={() => email && navigate(`/employees/${encodeURIComponent(email)}`)}
                className="sahay-card p-5 cursor-pointer hover:border-[var(--sahay-primary)]/40 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <EmployeeAvatar name={person.name} size="md" />
                    <div className="min-w-0">
                      <h3 className="text-[14.5px] font-semibold text-[var(--sahay-heading)] truncate">
                        {person.name}
                      </h3>
                      <p className="text-[12px] text-[var(--sahay-muted)] truncate">
                        {person.role} · {person.dept}
                      </p>
                    </div>
                  </div>
                  <StatusBadge variant={mapRiskToVariant(person.risk)} dot>
                    {person.risk || "Low"}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-3 gap-2 sahay-card-muted p-3 text-center">
                  <div>
                    <div className="text-[11px] text-[var(--sahay-muted)]">Health</div>
                    <div className="text-[14px] font-semibold text-[var(--sahay-heading)] tabular-nums">
                      {Number.isFinite(Number(person.healthScore)) ? Math.round(Number(person.healthScore)) : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--sahay-muted)]">Sentiment</div>
                    <div className="text-[14px] font-semibold text-[var(--sahay-heading)] tabular-nums">
                      {Number.isFinite(Number(person.sentimentScoreRaw)) ? Math.round(Number(person.sentimentScoreRaw)) : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--sahay-muted)]">Meetings</div>
                    <div className="text-[14px] font-semibold text-[var(--sahay-heading)] tabular-nums">
                      {person.totalMeetings || 0}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12px] text-[var(--sahay-muted)]">
                  <span>Manager: {person.manager || "Unassigned"}</span>
                  <span className="font-medium text-[var(--sahay-primary)]">View 360° →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-[12.5px] text-[var(--sahay-muted)] pt-1">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="sahay-btn-secondary px-3 py-1.5 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="sahay-btn-secondary px-3 py-1.5 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
