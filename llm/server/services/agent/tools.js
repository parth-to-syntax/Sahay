import { searchWithChromaOrFallback } from "../rag/chromaStore.js";
import { createCalendarMeeting, listCalendarEvents } from "../../mcp/calendarServer.js";

/**
 * Validated HR knowledge search tool (ChromaDB first, MongoDB cosine fallback).
 */
export async function toolSearchHrKnowledge({ query, orgId, employeeEmail, topK = 5, minScore = 0.25 }) {
  const start = performance.now();
  try {
    const result = await searchWithChromaOrFallback(
      query,
      { orgId, employeeEmail, excludeSensitive: true },
      { topK, minScore }
    );
    return {
      citations: result.citations,
      trace: {
        toolName: "search_hr_knowledge",
        arguments: { orgId, employeeEmail: employeeEmail || null, topK },
        status: "success",
        latencyMs: result.latencyMs,
        summary: `Retrieved ${result.citations.length} citation(s) via ${result.backend}.`,
      },
    };
  } catch (error) {
    return {
      citations: [],
      trace: {
        toolName: "search_hr_knowledge",
        arguments: { orgId, topK },
        status: "error",
        latencyMs: Number((performance.now() - start).toFixed(2)),
        summary: `RAG retrieval failed: ${error?.message || error}`,
      },
    };
  }
}

/**
 * Validated Google Calendar MCP read tool.
 */
export async function toolListCalendarEvents({ timeMinIso, timeMaxIso, maxResults = 10 } = {}) {
  const start = performance.now();
  const result = await listCalendarEvents({ timeMinIso, timeMaxIso, maxResults });
  const latencyMs = Number((performance.now() - start).toFixed(2));
  const ok = result.status === "ok";
  return {
    result,
    trace: {
      toolName: "mcp.list_calendar_events",
      arguments: { maxResults },
      status: ok ? "success" : "error",
      latencyMs,
      summary: ok ? `Found ${result.count} event(s).` : String(result.error || result.status),
    },
  };
}

/**
 * Validated Google Calendar MCP write tool (enforces human confirmation).
 */
export async function toolCreateCalendarMeeting(args) {
  const start = performance.now();
  const result = await createCalendarMeeting(args);
  const latencyMs = Number((performance.now() - start).toFixed(2));
  const status =
    result.status === "created"
      ? "success"
      : result.status === "confirmation_required"
        ? "pending_confirmation"
        : "error";

  return {
    result,
    trace: {
      toolName: "mcp.create_calendar_meeting",
      arguments: {
        summary: args.summary,
        startIso: args.startIso,
        endIso: args.endIso,
        confirmed: Boolean(args.confirmed),
      },
      status,
      latencyMs,
      summary: String(result.message || result.error || `Created event ${result.eventId}`),
    },
  };
}
