import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

/**
 * Deterministic helper: find open meeting slots between sorted busy events.
 */
export function computeFreeSlots(busyEvents = [], windowStartIso, windowEndIso, durationMinutes = 30) {
  const startMs = Date.parse(windowStartIso);
  const endMs = Date.parse(windowEndIso);
  const minGapMs = Math.max(1, Number(durationMinutes)) * 60_000;

  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return [];
  }

  const intervals = busyEvents
    .map((ev) => ({ start: Date.parse(ev.start), end: Date.parse(ev.end) }))
    .filter((iv) => Number.isFinite(iv.start) && Number.isFinite(iv.end) && iv.end > iv.start)
    .sort((a, b) => a.start - b.start);

  const slots = [];
  let cursor = startMs;

  for (const iv of intervals) {
    if (iv.start > cursor && iv.start - cursor >= minGapMs) {
      slots.push({ start: new Date(cursor).toISOString(), end: new Date(iv.start).toISOString() });
    }
    if (iv.end > cursor) {
      cursor = iv.end;
    }
  }

  if (endMs > cursor && endMs - cursor >= minGapMs) {
    slots.push({ start: new Date(cursor).toISOString(), end: new Date(endMs).toISOString() });
  }

  return slots;
}

function getBackendBaseUrl() {
  return String(process.env.BACKEND_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");
}

/**
 * Read tool: proxy upcoming calendar events from the existing Node backend's
 * Google Calendar connector so OAuth tokens stay centralized in one place.
 */
export async function listCalendarEvents({ timeMinIso, timeMaxIso, maxResults = 10 } = {}) {
  const params = new URLSearchParams();
  if (timeMinIso) params.set("timeMin", timeMinIso);
  if (timeMaxIso) params.set("timeMax", timeMaxIso);
  params.set("maxResults", String(Math.max(1, Math.min(Number(maxResults) || 10, 50))));

  const url = `${getBackendBaseUrl()}/api/calendar/google/events?${params.toString()}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      return {
        status: "backend_error",
        error: `Backend Google Calendar endpoint returned HTTP ${res.status}.`,
        events: [],
      };
    }
    const data = await res.json();
    const rawEvents = Array.isArray(data?.events) ? data.events : Array.isArray(data) ? data : [];
    const events = rawEvents.map((item) => ({
      id: item.id || null,
      summary: item.summary || "(No title)",
      start: item.start?.dateTime || item.start?.date || item.start || null,
      end: item.end?.dateTime || item.end?.date || item.end || null,
      attendees: Array.isArray(item.attendees)
        ? item.attendees.map((a) => (typeof a === "string" ? a : a?.email)).filter(Boolean)
        : [],
    }));
    return { status: "ok", count: events.length, events };
  } catch (error) {
    return {
      status: "not_connected",
      error: `Could not reach Google Calendar connector at ${url}: ${error.message}`,
      events: [],
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Write tool: create a Google Calendar event.
 * Strictly requires `confirmed: true` (human-in-the-loop safety guard).
 */
export async function createCalendarMeeting({
  summary,
  startIso,
  endIso,
  attendees = [],
  description = "",
  confirmed = false,
}) {
  if (!confirmed) {
    return {
      status: "confirmation_required",
      message: "Meeting creation requires explicit human approval before modifying Google Calendar.",
      proposedEvent: { summary, startIso, endIso, attendees, description },
    };
  }

  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return { status: "invalid_input", error: "endIso must be a valid ISO timestamp strictly after startIso." };
  }

  const url = `${getBackendBaseUrl()}/api/calendar/google/events`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary, start: startIso, end: endIso, attendees, description }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const detail = errBody?.error?.message || errBody?.message || `HTTP ${res.status}`;
      return {
        status: "backend_error",
        error: `Google Calendar error: ${detail}`,
      };
    }
    const created = await res.json();
    return {
      status: "created",
      eventId: created.id || created.eventId || null,
      htmlLink: created.htmlLink || null,
      summary: created.summary || summary,
    };
  } catch (error) {
    return {
      status: "not_connected",
      error: `Could not reach Google Calendar connector at ${url}: ${error.message}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export const MCP_TOOL_CATALOG = [
  { name: "list_calendar_events", mode: "read", requiresConfirmation: false },
  { name: "find_free_slots", mode: "read", requiresConfirmation: false },
  { name: "create_calendar_meeting", mode: "write", requiresConfirmation: true },
];

export function createSahayCalendarMcpServer() {
  const server = new McpServer({
    name: "sahay-google-calendar",
    version: "1.0.0",
  });

  server.tool(
    "list_calendar_events",
    "List upcoming Google Calendar events within an ISO-8601 time window.",
    {
      timeMinIso: z.string().optional(),
      timeMaxIso: z.string().optional(),
      maxResults: z.number().int().min(1).max(50).optional().default(10),
    },
    async (args) => {
      const result = await listCalendarEvents(args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.tool(
    "find_free_slots",
    "Find open meeting windows in Google Calendar for a requested duration.",
    {
      windowStartIso: z.string(),
      windowEndIso: z.string(),
      durationMinutes: z.number().int().min(15).max(240).optional().default(30),
    },
    async ({ windowStartIso, windowEndIso, durationMinutes }) => {
      const listed = await listCalendarEvents({
        timeMinIso: windowStartIso,
        timeMaxIso: windowEndIso,
        maxResults: 50,
      });
      const payload =
        listed.status === "ok"
          ? {
              status: "ok",
              durationMinutes,
              slots: computeFreeSlots(listed.events, windowStartIso, windowEndIso, durationMinutes),
            }
          : { status: listed.status, error: listed.error, slots: [] };
      return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
    }
  );

  server.tool(
    "create_calendar_meeting",
    "Create a Google Calendar event. Requires explicit human confirmation (`confirmed: true`).",
    {
      summary: z.string().min(1),
      startIso: z.string(),
      endIso: z.string(),
      attendees: z.array(z.string().email()).optional().default([]),
      description: z.string().optional().default(""),
      confirmed: z.boolean().optional().default(false),
    },
    async (args) => {
      const result = await createCalendarMeeting(args);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  return server;
}

// Run standalone over stdio when executed directly:
// node server/mcp/calendarServer.js
const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));
if (isDirectRun) {
  const server = createSahayCalendarMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
