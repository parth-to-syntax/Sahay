# 03 — Google Calendar MCP Server

**File:** `llm/server/mcp/calendarServer.js`  
**SDK:** `@modelcontextprotocol/sdk` (`McpServer` + `StdioServerTransport` + `zod`)  
**Run standalone:** `npm run mcp:calendar`  
**Inspect tools via HTTP:** `GET http://localhost:3001/mcp/tools`

## What Tools Are Exposed?

| Tool | Mode | Safety Rule | What It Does |
| :--- | :--- | :--- | :--- |
| `list_calendar_events` | Read | Auto-allowed | Lists upcoming events from the backend Google Calendar connector. |
| `find_free_slots` | Read | Auto-allowed | Runs deterministic `computeFreeSlots()` to find open windows between busy events. |
| `create_calendar_meeting` | **Write** | **`confirmed: true` required** | Blocks calendar mutation and returns `status: "confirmation_required"` with a proposed event payload until a human approves. |

## Why Reuse the Backend's Google OAuth Connector?

Instead of duplicating Google OAuth secrets inside the MCP server, `calendarServer.js` proxies calendar operations to `BACKEND_BASE_URL/api/google/calendar/events` with a 10-second timeout. Credentials stay centralized in one place.

## MCP vs. Ordinary Function Calling (Interview Question)

- **Function calling** couples tool definitions directly to one app and one LLM provider loop.
- **MCP (Model Context Protocol)** exposes tools over a standardized protocol (`McpServer` + JSON/Zod schemas) so *any* MCP-compatible client (Sahay, Claude Desktop, Cursor, another agent) can discover and invoke the same HR tools without rewriting glue code.

## Observed Demo Behavior

Calling `POST /agent/chat` with `"Schedule a 1:1 meeting with Alice tomorrow"`:
- Routed to `calendar_schedule`
- `mcp.create_calendar_meeting` returned `status: "pending_confirmation"`
- Used **0 LLM tokens** (`$0.00`) and completed in **`30.71ms`**
