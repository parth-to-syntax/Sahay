import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import {
  getUpcomingBrief,
  getMeetingTranscript,
  listMeetings,
  refreshGoogleCalendarMeetings,
  syncCalendarEventsIngest,
  syncFirefliesTranscripts,
} from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_MEETINGS } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { MeetingBrief } from "../components/ui/MeetingBrief";
import { StatusBadge } from "../components/ui/StatusBadge";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorState } from "../components/ui/ErrorState";
import { SkeletonTableRows } from "../components/ui/SkeletonLoader";

function toMeetingMillis(meetingAt) {
  const text = String(meetingAt || "").trim();
  if (!text) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const ts = new Date(`${text}T23:59:59`).getTime();
    return Number.isFinite(ts) ? ts : 0;
  }
  const ts = new Date(text).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

function getMeetingStatus(meetingAt) {
  const ts = toMeetingMillis(meetingAt);
  if (!ts) return "unknown";
  return ts >= Date.now() ? "upcoming" : "past";
}

function formatNameFromEmail(emailText) {
  const local = String(emailText || "").split("@")[0];
  if (!local) return "";
  return local
    .split(/[._-]/g)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function toDisplayDate(dateText) {
  const d = new Date(dateText);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function toDisplayTime(dateText) {
  const d = new Date(dateText);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function toSourceLabel(sourceText) {
  const source = String(sourceText || "").toLowerCase();
  if (source === "google_calendar") return "Google Calendar";
  return "Intelligence";
}

function mapBriefToSummary(brief = {}) {
  const concerns = Array.isArray(brief?.handleCarefully) ? brief.handleCarefully.join(", ") : "";
  const career = Array.isArray(brief?.whatChangedSinceLastMeeting)
    ? brief.whatChangedSinceLastMeeting.join(". ")
    : "";
  return { topics: brief?.executiveSummary || "", concerns, career };
}

function mapBriefSuggestions(brief = {}) {
  const starters = Array.isArray(brief?.conversationStarters) ? brief.conversationStarters : [];
  const followUps = Array.isArray(brief?.openFollowUps)
    ? brief.openFollowUps
        .map((item) => {
          const owner = String(item?.owner || "").trim();
          const task = String(item?.task || "").trim();
          if (!owner && !task) return "";
          return owner ? `${owner}: ${task}` : task;
        })
        .filter(Boolean)
    : [];
  return [...starters, ...followUps].slice(0, 8);
}

function MiniCalendar({ meetings, onSelectMeeting }) {
  const [viewDate, setViewDate] = useState(() => new Date());
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const monthName = viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const meetingMap = useMemo(() => {
    const map = {};
    meetings.forEach((m) => {
      if (!m.date) return;
      const parts = String(m.date).split("-");
      if (parts.length !== 3) return;
      const mYear = parseInt(parts[0], 10);
      const mMonth = parseInt(parts[1], 10) - 1;
      const mDay = parseInt(parts[2], 10);
      if (mYear === year && mMonth === month) {
        if (!map[mDay]) map[mDay] = [];
        map[mDay].push(m);
      }
    });
    return map;
  }, [meetings, month, year]);

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      <div className="flex items-center justify-between mb-2.5">
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          aria-label="Previous month"
          className="p-1 rounded-md text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-[13px] font-semibold text-[var(--sahay-heading)]">{monthName}</span>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          aria-label="Next month"
          className="p-1 rounded-md text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center mb-1">
        {dayNames.map((d) => (
          <div key={d} className="text-[10.5px] font-medium text-[var(--sahay-muted)] py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center">
        {cells.map((day, idx) => {
          const dayMeetings = day ? meetingMap[day] : null;
          const isToday =
            day === new Date().getDate() &&
            month === new Date().getMonth() &&
            year === new Date().getFullYear();

          return (
            <div
              key={idx}
              onClick={() => dayMeetings && dayMeetings[0] && onSelectMeeting(dayMeetings[0])}
              className={`h-8 rounded-md flex flex-col items-center justify-center relative text-[11.5px] transition-colors ${
                day
                  ? dayMeetings
                    ? "cursor-pointer bg-[var(--sahay-accent-soft)] text-[var(--sahay-primary)] font-semibold hover:opacity-85"
                    : isToday
                      ? "bg-[var(--sahay-surface-secondary)] text-[var(--sahay-heading)] font-semibold"
                      : "text-[var(--sahay-body)] hover:bg-[var(--sahay-surface-secondary)]/60"
                  : ""
              }`}
            >
              {day}
              {dayMeetings && (
                <span className="w-1 h-1 rounded-full bg-[var(--sahay-primary)] absolute bottom-1" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MeetingSummary() {
  const navigate = useNavigate();
  const { activeOrg, pushToast, markSyncedNow } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [meetings, setMeetings] = useState([]);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isBriefLoading, setIsBriefLoading] = useState(false);
  const [briefNotice, setBriefNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [sortMode, setSortMode] = useState("logical");
  const [isCalendarSyncing, setIsCalendarSyncing] = useState(false);
  const [isTranscriptSyncing, setIsTranscriptSyncing] = useState(false);

  const mapRows = useCallback((rows) => {
    const mapped = (Array.isArray(rows) ? rows : [])
      .map((row) => {
        const at = row.meetingAt || "";
        const participantEmail = row.employeeEmail || row.participants?.[0] || "";
        const brief = row.brief || null;
        return {
          id: row.meetingId,
          employeeEmail: participantEmail,
          empName: formatNameFromEmail(participantEmail) || "Participant",
          participants: Array.isArray(row.participants) ? row.participants : [],
          dept: row.dept || "",
          meetingAt: at,
          date: at ? String(at).slice(0, 10) : "",
          displayDate: toDisplayDate(at),
          time: toDisplayTime(at),
          type: row.title || "1:1 Check-in",
          transcript: Array.isArray(row.transcript) ? row.transcript : [],
          aiSummary: brief
            ? {
                topics: brief.executiveSummary || row.summary || "",
                concerns: Array.isArray(brief.handleCarefully) ? brief.handleCarefully.join(", ") : "",
                career: Array.isArray(brief.whatChangedSinceLastMeeting)
                  ? brief.whatChangedSinceLastMeeting.join(". ")
                  : "",
              }
            : {
                topics: row.summary || "",
                concerns: "",
                career: "",
              },
          suggestions: brief ? mapBriefSuggestions(brief) : [],
          brief,
          source: String(row.source || "llm").toLowerCase(),
          sourceLabel: toSourceLabel(row.source),
        };
      })
      .filter((row) => row.id);

    const seen = new Set();
    return mapped.filter((row) => {
      const key = `${String(row.employeeEmail || "").toLowerCase()}|${row.date}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, []);

  const loadMeetings = useCallback(async () => {
    setIsLoading(true);
    setError("");

    if (isDemo) {
      const deduped = mapRows(DEMO_MEETINGS);
      setMeetings(deduped);
      setSelectedMeeting(deduped[0] || null);
      setIsLoading(false);
      return;
    }

    try {
      let rows = [];
      try {
        const refreshed = await refreshGoogleCalendarMeetings({
          pastDays: 1,
          futureDays: 14,
          limit: 30,
        });
        rows = Array.isArray(refreshed?.data) ? refreshed.data : [];
      } catch {
        rows = [];
      }
      if (!rows.length) {
        rows = await listMeetings({ limit: 30 });
      }
      const deduped = mapRows(rows);
      setMeetings(deduped);
      setSelectedMeeting(deduped[0] || null);
    } catch (err) {
      setMeetings([]);
      setSelectedMeeting(null);
      setError(err?.message || "Unable to load live meetings");
    } finally {
      setIsLoading(false);
    }
  }, [isDemo, mapRows]);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  const filteredMeetings = useMemo(() => {
    const rows = meetings
      .map((meeting) => ({
        ...meeting,
        status: getMeetingStatus(meeting.meetingAt),
      }))
      .filter((meeting) => {
        if (statusFilter !== "all" && meeting.status !== statusFilter) return false;
        if (sourceFilter !== "all" && meeting.source !== sourceFilter) return false;
        return true;
      });

    rows.sort((a, b) => {
      const aTs = toMeetingMillis(a.meetingAt);
      const bTs = toMeetingMillis(b.meetingAt);
      if (sortMode === "date-asc") return aTs - bTs;
      if (sortMode === "date-desc") return bTs - aTs;
      const aUpcoming = a.status === "upcoming";
      const bUpcoming = b.status === "upcoming";
      if (aUpcoming && !bUpcoming) return -1;
      if (!aUpcoming && bUpcoming) return 1;
      if (aUpcoming && bUpcoming) return aTs - bTs;
      return bTs - aTs;
    });
    return rows;
  }, [meetings, sourceFilter, sortMode, statusFilter]);

  const meetingStats = useMemo(() => {
    const stats = { all: meetings.length, upcoming: 0, past: 0 };
    meetings.forEach((meeting) => {
      const status = getMeetingStatus(meeting.meetingAt);
      if (status === "upcoming") stats.upcoming += 1;
      if (status === "past") stats.past += 1;
    });
    return stats;
  }, [meetings]);

  useEffect(() => {
    if (!filteredMeetings.length) {
      setSelectedMeeting(null);
      return;
    }
    const stillVisible = selectedMeeting
      ? filteredMeetings.some((meeting) => meeting.id === selectedMeeting.id)
      : false;
    if (!stillVisible) setSelectedMeeting(filteredMeetings[0]);
  }, [filteredMeetings, selectedMeeting]);

  useEffect(() => {
    if (isDemo || !selectedMeeting?.id) return;
    let isMounted = true;
    async function hydrateTranscript() {
      try {
        const details = await getMeetingTranscript(selectedMeeting.id);
        if (!isMounted) return;
        const transcriptLines = Array.isArray(details?.transcript)
          ? details.transcript.map((line) => ({
              speaker: line?.speaker || line?.role || "Participant",
              text: line?.text || line?.message || "",
            }))
          : [];
        setSelectedMeeting((prev) =>
          prev && prev.id === selectedMeeting.id
            ? {
                ...prev,
                transcript: transcriptLines.length ? transcriptLines : prev.transcript,
                aiSummary: {
                  ...prev.aiSummary,
                  topics: details?.summary || prev.aiSummary.topics,
                },
              }
            : prev
        );
      } catch {
        // Keep current UI state when transcript endpoint returns 404/empty.
      }
    }
    hydrateTranscript();
    return () => {
      isMounted = false;
    };
  }, [isDemo, selectedMeeting?.id]);

  useEffect(() => {
    if (isDemo || !selectedMeeting?.employeeEmail) {
      setBriefNotice("");
      return;
    }
    let isMounted = true;
    const meetingId = selectedMeeting.id;

    async function hydrateBrief() {
      setIsBriefLoading(true);
      setBriefNotice("");
      try {
        const participantEmails = Array.isArray(selectedMeeting?.participants)
          ? selectedMeeting.participants
              .map((item) => (typeof item === "string" ? item : item?.email || ""))
              .map((value) => String(value || "").trim().toLowerCase())
              .filter((value) => value.includes("@"))
          : [];

        const response = await getUpcomingBrief(
          selectedMeeting.employeeEmail,
          selectedMeeting.meetingAt || undefined,
          participantEmails
        );
        if (!isMounted) return;

        const brief = response?.brief || response?.data?.brief || null;
        const participantInsights = Array.isArray(response?.participantInsights)
          ? response.participantInsights
          : Array.isArray(response?.data?.participantInsights)
            ? response.data.participantInsights
            : [];
        const message = response?.message || response?.data?.message || "";
        const relationshipStatus =
          response?.relationshipStatus ||
          response?.data?.relationshipStatus ||
          brief?.relationshipStatus ||
          "";

        if (!brief) {
          setSelectedMeeting((prev) =>
            prev && prev.id === meetingId
              ? { ...prev, brief: { ...(prev.brief || {}), participantInsights } }
              : prev
          );
          setBriefNotice(message || "Brief generation is queued. Select this meeting again shortly.");
          return;
        }

        const mappedSummary = mapBriefToSummary(brief);
        const suggestions = mapBriefSuggestions(brief);
        setSelectedMeeting((prev) =>
          prev && prev.id === meetingId
            ? {
                ...prev,
                aiSummary: {
                  topics: mappedSummary.topics || prev.aiSummary.topics,
                  concerns: mappedSummary.concerns,
                  career: mappedSummary.career,
                },
                suggestions,
                brief: {
                  ...brief,
                  healthBand: brief?.healthBand || "",
                  recommendedTone: brief?.recommendedTone || "",
                  relationshipStatus,
                  participantInsights,
                },
              }
            : prev
        );
      } catch {
        if (!isMounted) return;
        setBriefNotice("Unable to fetch upcoming brief guidance right now.");
      } finally {
        if (isMounted) setIsBriefLoading(false);
      }
    }

    hydrateBrief();
    return () => {
      isMounted = false;
    };
  }, [isDemo, selectedMeeting?.id, selectedMeeting?.employeeEmail, selectedMeeting?.meetingAt, selectedMeeting?.participants]);

  async function handleCalendarSync() {
    if (isDemo) {
      pushToast({
        title: "Sample Demo Workspace",
        description: "Switch to a Live Organization in the sidebar to trigger Google Calendar ingestion.",
        variant: "info",
      });
      return;
    }
    try {
      setIsCalendarSyncing(true);
      const ingest = await syncCalendarEventsIngest({
        calendarId: "primary",
        pastDays: 1,
        futureDays: 14,
      });
      markSyncedNow();
      pushToast({
        title: "Calendar sync completed",
        description: `Stored ${Number(ingest?.eventsStored || 0)} events and ${Number(ingest?.participantsStored || 0)} participant links.`,
        variant: "success",
      });
      loadMeetings();
    } catch (err) {
      pushToast({
        title: "Calendar sync failed",
        description: err?.message || "Verify Google Calendar OAuth configuration.",
        variant: "danger",
      });
    } finally {
      setIsCalendarSyncing(false);
    }
  }

  async function handleTranscriptSync() {
    if (isDemo) {
      pushToast({
        title: "Sample Demo Workspace",
        description: "Switch to a Live Organization to ingest Fireflies transcripts.",
        variant: "info",
      });
      return;
    }
    try {
      setIsTranscriptSyncing(true);
      const ingest = await syncFirefliesTranscripts({ syncHrToCalendar: true, limit: 100 });
      markSyncedNow();
      pushToast({
        title: "Transcript sync completed",
        description: `Processed ${Number(ingest?.transcriptsSeen || 0)} transcripts and updated ${Number(ingest?.meetingsUpserted || 0)} meetings.`,
        variant: "success",
      });
      loadMeetings();
    } catch (err) {
      pushToast({
        title: "Transcript sync failed",
        description: err?.message || "Unable to pull transcripts.",
        variant: "danger",
      });
    } finally {
      setIsTranscriptSyncing(false);
    }
  }

  async function handleCopyBrief() {
    if (!selectedMeeting) return;
    const text = [
      `Pre-Meeting Brief: ${selectedMeeting.empName} — ${selectedMeeting.type}`,
      `Date: ${selectedMeeting.displayDate} ${selectedMeeting.time}`,
      "",
      `Executive Summary: ${selectedMeeting.aiSummary?.topics || "N/A"}`,
      selectedMeeting.aiSummary?.career ? `Changes Since Last Meeting: ${selectedMeeting.aiSummary.career}` : "",
      selectedMeeting.aiSummary?.concerns ? `Sensitivity Topics: ${selectedMeeting.aiSummary.concerns}` : "",
      "",
      "Conversation Starters & Follow-Ups:",
      ...(selectedMeeting.suggestions || []).map((s) => `- ${s}`),
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(text);
      pushToast({ title: "Meeting brief copied", variant: "success" });
    } catch {
      pushToast({ title: "Clipboard permission blocked", variant: "warning" });
    }
  }

  function handleExportBrief() {
    if (!selectedMeeting) return;
    const blob = new Blob([JSON.stringify(selectedMeeting, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sahay-brief-${selectedMeeting.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Brief exported as JSON", variant: "success" });
  }

  const openFollowUps = Array.isArray(selectedMeeting?.brief?.openFollowUps)
    ? selectedMeeting.brief.openFollowUps
    : [];
  const participantInsights = Array.isArray(selectedMeeting?.brief?.participantInsights)
    ? selectedMeeting.brief.participantInsights
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meeting Intelligence"
        subtitle="Prepare for upcoming 1:1s with executive briefs, open commitments, and verified transcript context."
        actions={
          <>
            <button
              type="button"
              onClick={handleCalendarSync}
              disabled={isCalendarSyncing || isTranscriptSyncing}
              className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCalendarSyncing ? "animate-spin" : ""}`} />
              Sync Calendar
            </button>
            <button
              type="button"
              onClick={handleTranscriptSync}
              disabled={isTranscriptSyncing || isCalendarSyncing}
              className="sahay-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTranscriptSyncing ? "animate-spin" : ""}`} />
              Sync Transcripts
            </button>
          </>
        }
      />

      {error && (
        <ErrorState
          title="Unable to sync live meeting schedule"
          message={`${error}. Verify backend & Google Calendar connectivity in Integrations.`}
          onRetry={loadMeetings}
        />
      )}

      {isLoading ? (
        <SkeletonTableRows rows={5} cols={3} />
      ) : meetings.length === 0 ? (
        <EmptyState
          icon={CalendarIcon}
          title="No meetings indexed yet"
          description="Connect Google Calendar or Fireflies to pull upcoming 1:1 schedules and historical conversation summaries."
          actionLabel="Open Integrations"
          onAction={() => navigate("/integrations")}
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT — Calendar & Upcoming/Past Queue */}
          <section className="xl:col-span-4 sahay-card overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)] flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--sahay-heading)]">
                <CalendarIcon className="w-4 h-4 text-[var(--sahay-primary)]" />
                Upcoming &amp; Recent 1:1s
              </span>
              <span className="text-[11.5px] text-[var(--sahay-muted)] tabular-nums">
                {filteredMeetings.length} shown
              </span>
            </div>

            <div className="p-3.5 border-b border-[var(--sahay-border)] space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: `All (${meetingStats.all})` },
                  { id: "upcoming", label: `Upcoming (${meetingStats.upcoming})` },
                  { id: "past", label: `Past (${meetingStats.past})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                      statusFilter === tab.id
                        ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
                        : "bg-[var(--sahay-surface-secondary)] text-[var(--sahay-body)] hover:text-[var(--sahay-heading)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="sahay-input px-2.5 py-1.5 text-[12px]"
                  aria-label="Filter by source"
                >
                  <option value="all">All sources</option>
                  <option value="google_calendar">Google Calendar</option>
                  <option value="llm">Intelligence</option>
                </select>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value)}
                  className="sahay-input px-2.5 py-1.5 text-[12px]"
                  aria-label="Sort meetings"
                >
                  <option value="logical">Upcoming first</option>
                  <option value="date-asc">Date ascending</option>
                  <option value="date-desc">Date descending</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 border-b border-[var(--sahay-border)]">
              <MiniCalendar meetings={filteredMeetings} onSelectMeeting={setSelectedMeeting} />
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2 space-y-1.5">
              {filteredMeetings.map((m) => {
                const isSelected = selectedMeeting?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMeeting(m)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      isSelected
                        ? "border-[var(--sahay-primary)] bg-[var(--sahay-accent-soft)]"
                        : "border-transparent hover:border-[var(--sahay-border)] hover:bg-[var(--sahay-surface-secondary)]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-semibold text-[var(--sahay-heading)] truncate">
                        {m.empName}
                      </span>
                      <StatusBadge variant={m.status === "upcoming" ? "primary" : "neutral"}>
                        {m.status === "upcoming" ? "Upcoming" : "Past"}
                      </StatusBadge>
                    </div>
                    <p className="text-[12px] text-[var(--sahay-body)] truncate mt-0.5">{m.type}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--sahay-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {m.displayDate} · {m.time}
                      </span>
                      <span>{m.sourceLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* CENTER — Executive Pre-Meeting Brief & Transcript */}
          <section className="xl:col-span-5 space-y-5">
            {isBriefLoading && (
              <div className="sahay-card-muted px-4 py-2.5 text-[12.5px] text-[var(--sahay-muted)]">
                Refreshing grounded pre-meeting brief...
              </div>
            )}
            {briefNotice && (
              <div className="sahay-card-muted px-4 py-2.5 text-[12.5px] text-[var(--sahay-muted)]">
                {briefNotice}
              </div>
            )}

            <MeetingBrief
              meeting={selectedMeeting}
              onCopyBrief={handleCopyBrief}
              onExportBrief={handleExportBrief}
            />

            <div className="sahay-card p-5 space-y-3">
              <h3 className="text-[14px] font-semibold text-[var(--sahay-heading)]">
                Transcript Excerpt &amp; Source Notes
              </h3>
              {Array.isArray(selectedMeeting?.transcript) && selectedMeeting.transcript.length > 0 ? (
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {selectedMeeting.transcript.map((line, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/60 p-3 text-[12.5px]"
                    >
                      <span className="font-semibold text-[var(--sahay-heading)]">{line.speaker}: </span>
                      <span className="text-[var(--sahay-body)]">{line.text}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[var(--sahay-muted)]">
                  No verbatim transcript lines attached for this meeting yet.
                </p>
              )}
            </div>
          </section>

          {/* RIGHT — Open Commitments & Preparation Checklist */}
          <section className="xl:col-span-3 space-y-5">
            <div className="sahay-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[var(--sahay-heading)]">
                  Open Commitments
                </h3>
                <StatusBadge variant="neutral">{openFollowUps.length}</StatusBadge>
              </div>
              {openFollowUps.length === 0 ? (
                <p className="text-[12.5px] text-[var(--sahay-muted)]">
                  No unresolved action items logged from previous meetings.
                </p>
              ) : (
                <ul className="space-y-2">
                  {openFollowUps.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg border border-[var(--sahay-border)] p-3 text-[12.5px] space-y-1"
                    >
                      <div className="inline-flex items-center gap-1.5 font-medium text-[var(--sahay-primary)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {item.owner || "Owner TBD"}
                      </div>
                      <p className="text-[var(--sahay-body)]">{item.task}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="sahay-card p-5 space-y-3">
              <h3 className="text-[14px] font-semibold text-[var(--sahay-heading)] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[var(--sahay-primary)]" />
                Participant Context
              </h3>
              {selectedMeeting?.employeeEmail ? (
                <div className="space-y-2.5 text-[12.5px]">
                  <p className="text-[var(--sahay-body)]">
                    Primary participant:{" "}
                    <span className="font-semibold text-[var(--sahay-heading)]">
                      {selectedMeeting.empName}
                    </span>
                  </p>
                  <p className="text-[var(--sahay-muted)] break-all">{selectedMeeting.employeeEmail}</p>
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/employees/${encodeURIComponent(selectedMeeting.employeeEmail)}`)
                    }
                    className="sahay-btn-secondary w-full py-2 text-center"
                  >
                    Open 360 Employee Profile
                  </button>
                </div>
              ) : null}

              {participantInsights.length > 0 && (
                <div className="pt-3 border-t border-[var(--sahay-border)] space-y-2">
                  {participantInsights.map((insight, idx) => (
                    <div key={idx} className="text-[12px] text-[var(--sahay-body)] sahay-card-muted p-2.5">
                      <span className="font-semibold text-[var(--sahay-heading)] block">
                        {insight.name || insight.email}
                      </span>
                      <span>{insight.summary || insight.note || "Signal context indexed"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
