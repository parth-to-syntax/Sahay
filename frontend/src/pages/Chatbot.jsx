import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Filter,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  createChatSession,
  deleteChatSession,
  getChatSessionHistory,
  listChatSessions,
  sendAgentChatQuery,
  sendChatQuery,
} from "../lib/api";
import { useSaas } from "../context/SaasContext";
import { DEMO_CHAT_RESPONSE } from "../data/demoWorkspace";
import { PageHeader } from "../components/ui/PageHeader";
import { ChatMessage } from "../components/ui/ChatMessage";
import { SourceCitation } from "../components/ui/SourceCitation";
import { ConfirmationDialog } from "../components/ui/ConfirmationDialog";
import { StatusBadge } from "../components/ui/StatusBadge";

const CHATBOT_STORAGE_KEY = "hrx.chatbot.state.v2";

const DEFAULT_MESSAGES = [
  {
    id: "welcome",
    sender: "bot",
    text: "Hello! I am the SAHAY AI HR Copilot. Ask about workforce sentiment across departments, emerging workload signals, unresolved commitments, or upcoming 1:1 preparation.",
    transcriptCards: [],
    filters: {},
    count: 0,
  },
];

const SUGGESTED_QUESTIONS = [
  "Summarize workforce sentiment across departments.",
  "What are the emerging workload concerns?",
  "Prepare me for my upcoming 1:1 meetings.",
  "Show unresolved commitments from recent meetings.",
  "Compare workforce health over the past 90 days.",
];

const FOLLOW_UP_PROMPTS = [
  "Which manager follow-ups are overdue from last week?",
  "Draft coaching questions for this team without surfacing confidential excerpts.",
  "Highlight positive momentum signals across Engineering and Product.",
];

function mapSessionMessagesToUi(rows = []) {
  return rows
    .map((row, idx) => {
      const role = String(row?.role || "assistant").toLowerCase();
      const text = String(row?.content || "").trim();
      if (!text) return null;
      const sender = role === "user" ? "user" : "bot";
      const metadata = row?.metadata && typeof row.metadata === "object" ? row.metadata : {};
      return {
        id: `db-${String(row?.messageIndex ?? idx)}-${String(row?.createdAt || "")}-${idx}`,
        sender,
        text,
        transcriptCards: sender === "bot" && Array.isArray(metadata.transcriptCards) ? metadata.transcriptCards : [],
        filters: sender === "bot" && metadata.filters && typeof metadata.filters === "object" ? metadata.filters : {},
        count: sender === "bot" ? Number(metadata.count || 0) : 0,
      };
    })
    .filter(Boolean);
}

function toSessionTitle(session, fallback = "New conversation") {
  const explicit = String(session?.title || "").trim();
  return explicit || fallback;
}

function firstUserPromptFromHistory(rows = []) {
  const firstUser = rows.find((row) => String(row?.role || "").toLowerCase() === "user");
  return String(firstUser?.content || "").trim();
}

function formatFilterLabel(key) {
  return String(key || "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatFilterValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value && typeof value === "object") return JSON.stringify(value);
  return String(value ?? "");
}

export function Chatbot() {
  const navigate = useNavigate();
  const { activeOrg, user, pushToast } = useSaas();
  const isDemo = Boolean(activeOrg?.isDemo);

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);
  const [sessionId, setSessionId] = useState("");
  const [sessions, setSessions] = useState([]);
  const [messages, setMessages] = useState(DEFAULT_MESSAGES);
  const [deleteTargetId, setDeleteTargetId] = useState("");
  const [selectedCitation, setSelectedCitation] = useState(null);
  const [pendingCalendarAction, setPendingCalendarAction] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  useEffect(() => {
    let isMounted = true;

    async function hydrateFromDb() {
      if (isDemo) {
        setSessionId("demo-session-1");
        setSessions([
          {
            sessionId: "demo-session-1",
            title: "Workforce sentiment overview",
            lastMessageAt: new Date().toISOString(),
            startedAt: new Date().toISOString(),
          },
        ]);
        setMessages([
          ...DEFAULT_MESSAGES,
          {
            id: "demo-user-1",
            sender: "user",
            text: "Summarize workforce sentiment across departments.",
            transcriptCards: [],
            filters: {},
            count: 0,
          },
          {
            id: "demo-bot-1",
            sender: "bot",
            text: DEMO_CHAT_RESPONSE.answer,
            transcriptCards: DEMO_CHAT_RESPONSE.transcriptCards,
            filters: DEMO_CHAT_RESPONSE.filters,
            count: DEMO_CHAT_RESPONSE.count,
          },
        ]);
        setIsHydrating(false);
        return;
      }

      let parsed = null;
      try {
        const raw = window.localStorage.getItem(CHATBOT_STORAGE_KEY);
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = null;
      }

      const cachedMessages = Array.isArray(parsed?.messages) ? parsed.messages : [];
      const cachedSessionId = String(parsed?.sessionId || "").trim();
      if (cachedMessages.length > 0) setMessages(cachedMessages);
      if (cachedSessionId) setSessionId(cachedSessionId);

      try {
        const listed = await listChatSessions({ limit: 50 }).catch(() => []);
        if (!isMounted) return;

        const normalizedSessions = Array.isArray(listed)
          ? listed
              .map((row) => ({
                sessionId: String(row?.sessionId || "").trim(),
                title: toSessionTitle(row),
                lastMessageAt: row?.lastMessageAt || row?.startedAt || "",
                startedAt: row?.startedAt || "",
              }))
              .filter((row) => row.sessionId)
          : [];

        if (normalizedSessions.length > 0) setSessions(normalizedSessions);

        let activeSessionId = cachedSessionId;
        if (
          !activeSessionId ||
          (normalizedSessions.length > 0 && !normalizedSessions.some((row) => row.sessionId === activeSessionId))
        ) {
          activeSessionId = normalizedSessions[0]?.sessionId || "";
        }

        if (!activeSessionId) {
          const created = await createChatSession();
          activeSessionId = String(created?.sessionId || "").trim();
          if (activeSessionId) {
            setSessions((prev) => [
              {
                sessionId: activeSessionId,
                title: toSessionTitle(created),
                lastMessageAt: created?.lastMessageAt || created?.startedAt || new Date().toISOString(),
                startedAt: created?.startedAt || new Date().toISOString(),
              },
              ...prev.filter((row) => row.sessionId !== activeSessionId),
            ]);
          }
        }

        if (!isMounted) return;
        if (activeSessionId) {
          setSessionId(activeSessionId);
          const historyPayload = await getChatSessionHistory(activeSessionId, 180);
          if (!isMounted) return;
          const historyRows = Array.isArray(historyPayload?.data) ? historyPayload.data : [];
          const restoredMessages = mapSessionMessagesToUi(historyRows);
          if (restoredMessages.length > 0) {
            setMessages(restoredMessages);
            const fallbackTitle = firstUserPromptFromHistory(historyRows) || "Current conversation";
            setSessions((prev) =>
              prev.map((row) =>
                row.sessionId === activeSessionId && (!row.title || row.title === "New conversation")
                  ? { ...row, title: fallbackTitle }
                  : row
              )
            );
          } else if (cachedMessages.length === 0) {
            setMessages(DEFAULT_MESSAGES);
          }
        }
      } catch {
        if (!isMounted) return;
        if (cachedMessages.length === 0) setMessages(DEFAULT_MESSAGES);
      } finally {
        if (isMounted) setIsHydrating(false);
      }
    }

    hydrateFromDb();
    return () => {
      isMounted = false;
    };
  }, [isDemo]);

  useEffect(() => {
    if (isDemo) return;
    try {
      window.localStorage.setItem(
        CHATBOT_STORAGE_KEY,
        JSON.stringify({ sessionId, messages: messages.slice(-60) })
      );
    } catch {
      // ignore quota errors
    }
  }, [isDemo, messages, sessionId]);

  async function handleSend(promptOverride) {
    const nextInput = (typeof promptOverride === "string" ? promptOverride : input).trim();
    if (!nextInput || isSending || isHydrating) return;

    if (isDemo) {
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: "user", text: nextInput, transcriptCards: [], filters: {}, count: 0 },
        {
          id: `b-${Date.now() + 1}`,
          sender: "bot",
          text: `${DEMO_CHAT_RESPONSE.answer}\n\n[Demo Workspace Preview for query: "${nextInput}"]`,
          transcriptCards: DEMO_CHAT_RESPONSE.transcriptCards,
          filters: { ...DEMO_CHAT_RESPONSE.filters, promptTopic: nextInput.slice(0, 32) },
          count: DEMO_CHAT_RESPONSE.count,
        },
      ]);
      setInput("");
      return;
    }

    let activeSessionId = String(sessionId || "").trim();
    if (!activeSessionId) {
      try {
        const created = await createChatSession();
        activeSessionId = String(created?.sessionId || "").trim();
        if (activeSessionId) setSessionId(activeSessionId);
      } catch {
        // let chat query generate session fallback
      }
    }

    setIsSending(true);
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: "user", text: nextInput }].slice(-60));

    setSessions((prev) => {
      const current = [...prev];
      const idx = current.findIndex((row) => row.sessionId === activeSessionId);
      const now = new Date().toISOString();
      const existing = idx >= 0 ? current[idx] : null;
      const next = {
        sessionId: activeSessionId || `temp-${Date.now()}`,
        title:
          !existing?.title || existing.title === "New conversation" || existing.title === "New chat"
            ? nextInput.slice(0, 64)
            : existing.title,
        lastMessageAt: now,
      };
      if (idx >= 0) current.splice(idx, 1);
      return [next, ...current].slice(0, 50);
    });
    setInput("");

    try {
      const result = await sendAgentChatQuery(nextInput, { orgId: activeOrg?.orgId || "org-live" });
      if (result?.pendingAction?.requiresConfirmation) {
        setPendingCalendarAction({
          query: nextInput,
          action: result.pendingAction,
        });
      }
      setMessages((prev) =>
        [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: result.answer || "I could not generate a grounded response for that request.",
            transcriptCards: Array.isArray(result.sources)
              ? result.sources.map((s) => ({
                  title: s.documentId,
                  source: s.sourceSystem,
                  excerpt: s.excerpt,
                  score: s.score,
                }))
              : [],
            filters: { intent: result.intent },
            count: Array.isArray(result.sources) ? result.sources.length : 0,
          },
        ].slice(-60)
      );
    } catch (err) {
      const status = Number(err?.status || 0);
      const message = String(err?.message || "Request could not be completed.");
      const botText =
        status === 400
          ? `Your request needs adjustment: ${message}`
          : "The intelligence backend is currently unavailable. Verify backend and LLM services are active, then try again.";

      setMessages((prev) =>
        [
          ...prev,
          { id: `bot-${Date.now()}`, sender: "bot", text: botText, transcriptCards: [], filters: {}, count: 0 },
        ].slice(-60)
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleConfirmCalendarAction() {
    if (!pendingCalendarAction || isSending) return;
    const { query, action } = pendingCalendarAction;
    setPendingCalendarAction(null);
    setIsSending(true);
    try {
      const result = await sendAgentChatQuery(query, {
        orgId: activeOrg?.orgId || "org-live",
        confirmAction: {
          summary: action.summary,
          startIso: action.startIso,
          endIso: action.endIso,
          attendees: action.attendees || [],
          description: action.description || "",
        },
      });
      setMessages((prev) =>
        [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: result.answer || "Meeting action completed.",
            transcriptCards: [],
            filters: { intent: result.intent },
            count: 0,
          },
        ].slice(-60)
      );
    } catch (err) {
      setMessages((prev) =>
        [
          ...prev,
          {
            id: `bot-${Date.now()}`,
            sender: "bot",
            text: `Could not confirm meeting: ${err?.message || "request failed"}`,
            transcriptCards: [],
            filters: {},
            count: 0,
          },
        ].slice(-60)
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleSelectSession(nextSessionId) {
    const key = String(nextSessionId || "").trim();
    if (!key || key === sessionId || isHydrating || isSending || isDemo) return;
    setIsHydrating(true);
    setSessionId(key);
    setInput("");
    try {
      const historyPayload = await getChatSessionHistory(key, 180);
      const historyRows = Array.isArray(historyPayload?.data) ? historyPayload.data : [];
      const restored = mapSessionMessagesToUi(historyRows);
      setMessages(restored.length > 0 ? restored : DEFAULT_MESSAGES);
    } catch {
      setMessages(DEFAULT_MESSAGES);
    } finally {
      setIsHydrating(false);
    }
  }

  async function handleCreateNewChat() {
    if (isHydrating || isSending) return;
    if (isDemo) {
      setMessages(DEFAULT_MESSAGES);
      pushToast({ title: "Started fresh demo conversation", variant: "info" });
      return;
    }
    setIsHydrating(true);
    setInput("");
    try {
      const created = await createChatSession();
      const createdId = String(created?.sessionId || "").trim();
      if (!createdId) return;
      setSessionId(createdId);
      setMessages(DEFAULT_MESSAGES);
      setSessions((prev) => [
        {
          sessionId: createdId,
          title: toSessionTitle(created),
          lastMessageAt: created?.lastMessageAt || created?.startedAt || new Date().toISOString(),
        },
        ...prev.filter((row) => row.sessionId !== createdId),
      ].slice(0, 50));
    } finally {
      setIsHydrating(false);
    }
  }

  async function confirmDeleteSession() {
    const key = deleteTargetId;
    setDeleteTargetId("");
    if (!key || isDemo) return;
    setIsHydrating(true);
    try {
      await deleteChatSession(key);
      const nextSessions = sessions.filter((item) => item.sessionId !== key);
      setSessions(nextSessions);
      if (sessionId === key) {
        if (nextSessions[0]?.sessionId) {
          await handleSelectSession(nextSessions[0].sessionId);
        } else {
          await handleCreateNewChat();
        }
      }
      pushToast({ title: "Conversation deleted", variant: "success" });
    } catch {
      pushToast({ title: "Unable to delete session", variant: "danger" });
    } finally {
      setIsHydrating(false);
    }
  }

  const latestBotMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.sender === "bot" && (messages[i].transcriptCards?.length || Object.keys(messages[i].filters || {}).length)) {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  const citations = latestBotMessage?.transcriptCards || [];
  const appliedFilters = latestBotMessage?.filters || {};

  return (
    <div className="space-y-5">
      <ConfirmationDialog
        open={Boolean(deleteTargetId)}
        title="Delete conversation"
        description="This removes the selected AI HR Copilot conversation history from your workspace."
        confirmLabel="Delete conversation"
        destructive
        onConfirm={confirmDeleteSession}
        onCancel={() => setDeleteTargetId("")}
      />

      <PageHeader
        title="AI HR Copilot"
        subtitle="Query structured workforce telemetry, RAG-indexed 1:1 transcripts, and open retention signals with source citations."
        actions={
          <button
            type="button"
            onClick={handleCreateNewChat}
            disabled={isSending || isHydrating}
            className="sahay-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2"
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch min-h-[640px]">
        {/* LEFT — Conversation History */}
        <aside className="xl:col-span-3 sahay-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)] flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--sahay-heading)]">
              <MessageSquare className="w-4 h-4 text-[var(--sahay-primary)]" />
              Conversations
            </span>
            <StatusBadge variant="neutral">{sessions.length}</StatusBadge>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1 max-h-[540px]">
            {sessions.map((chat) => {
              const active = chat.sessionId === sessionId;
              return (
                <div
                  key={chat.sessionId}
                  className={`group flex items-center gap-1 rounded-lg border transition-colors ${
                    active
                      ? "bg-[var(--sahay-accent-soft)] border-[var(--sahay-primary)]/40"
                      : "border-transparent hover:border-[var(--sahay-border)] hover:bg-[var(--sahay-surface-secondary)]/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectSession(chat.sessionId)}
                    className="flex-1 text-left px-3 py-2 text-[13px] font-medium text-[var(--sahay-heading)] truncate"
                    title={chat.title}
                  >
                    {chat.title}
                  </button>
                  {!isDemo && (
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(chat.sessionId)}
                      aria-label="Delete conversation"
                      className="mr-1.5 p-1 rounded text-[var(--sahay-muted)] hover:text-[var(--sahay-danger)] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
            {sessions.length === 0 && (
              <p className="text-[12.5px] text-[var(--sahay-muted)] px-2 py-4 text-center">
                No previous sessions. Start typing below.
              </p>
            )}
          </div>

          <div className="p-3.5 border-t border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/50 text-[11.5px] text-[var(--sahay-muted)] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--sahay-primary)] shrink-0 mt-0.5" />
            <span>Scoped to {activeOrg?.name} · Access role: {user?.role}</span>
          </div>
        </aside>

        {/* CENTER — Main Chat Workspace */}
        <section className="xl:col-span-6 sahay-card flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--sahay-border)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[var(--sahay-primary)]" />
              <h2 className="text-[14px] font-semibold text-[var(--sahay-heading)]">Workspace Copilot</h2>
            </div>
            <StatusBadge variant="primary" dot>
              RAG Grounded
            </StatusBadge>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[460px]">
            {isHydrating && (
              <div className="text-[12px] text-[var(--sahay-muted)]">Restoring session history...</div>
            )}

            {messages.map((msg, i) => (
              <ChatMessage key={msg.id || i} message={msg} />
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-[13px] text-[var(--sahay-muted)] pl-11">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--sahay-primary)]" />
                Retrieving grounded context...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-[var(--sahay-border)] bg-[var(--sahay-surface-secondary)]/40 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(messages.length <= 2 ? SUGGESTED_QUESTIONS : FOLLOW_UP_PROMPTS).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  disabled={isSending || isHydrating}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--sahay-border)] bg-[var(--sahay-surface)] px-3 py-1 text-[11.5px] font-medium text-[var(--sahay-body)] hover:border-[var(--sahay-primary)]/40 hover:text-[var(--sahay-primary)] transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-[var(--sahay-primary)]" />
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about workforce sentiment, commitments, or departments..."
                disabled={isSending || isHydrating}
                className="sahay-input flex-1 px-3.5 py-2.5"
              />
              <button
                type="submit"
                disabled={isSending || isHydrating || !input.trim()}
                aria-label="Send message"
                className="sahay-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT — Evidence & Citation Inspector */}
        <aside className="xl:col-span-3 sahay-card p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--sahay-border)] pb-3">
            <h2 className="text-[14px] font-semibold text-[var(--sahay-heading)]">
              Evidence &amp; Citations
            </h2>
            <StatusBadge variant="neutral">{citations.length}</StatusBadge>
          </div>

          {Object.keys(appliedFilters).length > 0 && (
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--sahay-muted)]">
                <Filter className="w-3 h-3" /> Metadata Filters Applied
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(appliedFilters).map(([k, v]) => (
                  <StatusBadge key={k} variant="primary">
                    {formatFilterLabel(k)}: {formatFilterValue(v)}
                  </StatusBadge>
                ))}
              </div>
            </div>
          )}

          {citations.length === 0 ? (
            <p className="text-[12.5px] text-[var(--sahay-muted)] leading-relaxed">
              Ask a question to inspect retrieved transcript summaries, participant sources, and metadata scopes here.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto">
              {citations.map((card, idx) => (
                <SourceCitation
                  key={`${card.employeeEmail || "cite"}-${idx}`}
                  card={card}
                  onSelect={(item) => setSelectedCitation(item)}
                />
              ))}
            </div>
          )}

          {selectedCitation?.employeeEmail && (
            <div className="sahay-card-muted p-3 space-y-2">
              <div className="text-[12.5px] font-semibold text-[var(--sahay-heading)]">
                {selectedCitation.employeeName || selectedCitation.employeeEmail}
              </div>
              <p className="text-[12px] text-[var(--sahay-body)]">{selectedCitation.summary}</p>
              {!isDemo && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/employees/${encodeURIComponent(selectedCitation.employeeEmail)}`)
                  }
                  className="sahay-btn-secondary w-full py-1.5 text-[12px]"
                >
                  Open Employee Profile
                </button>
              )}
            </div>
          )}
        </aside>
      </div>

      <ConfirmationDialog
        open={Boolean(pendingCalendarAction)}
        title="Confirm Google Calendar Meeting"
        description={
          pendingCalendarAction
            ? `Title: ${pendingCalendarAction.action.summary}\nStart: ${pendingCalendarAction.action.startIso}\nEnd: ${pendingCalendarAction.action.endIso}`
            : ""
        }
        confirmLabel="Allow & Create"
        cancelLabel="Cancel"
        onCancel={() => setPendingCalendarAction(null)}
        onConfirm={handleConfirmCalendarAction}
      />
    </div>
  );
}
