import { Bot, Copy, Check, User } from "lucide-react";
import { useState } from "react";

function renderFormattedText(text) {
  const lines = String(text || "").split("\n");
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      return (
        <li key={idx} className="ml-4 list-disc">
          {trimmed.slice(2)}
        </li>
      );
    }
    return (
      <p key={idx} className="leading-relaxed">
        {line}
      </p>
    );
  });
}

export function ChatMessage({ message }) {
  const [copied, setCopied] = useState(false);
  const isUser = message?.sender === "user";

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(String(message?.text || ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
          isUser
            ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)] border-transparent"
            : "bg-[var(--sahay-surface-secondary)] text-[var(--sahay-primary)] border-[var(--sahay-border)]"
        }`}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      <div
        className={`max-w-[82%] min-w-0 overflow-hidden break-words [overflow-wrap:anywhere] rounded-xl px-4 py-3 text-[13.5px] ${
          isUser
            ? "bg-[var(--sahay-primary)] text-[var(--sahay-primary-fg)]"
            : "sahay-card text-[var(--sahay-body)]"
        }`}
      >
        <div className="space-y-1">{renderFormattedText(message?.text)}</div>

        {!isUser && message?.text && (
          <div className="mt-2.5 pt-2 border-t border-[var(--sahay-border)] flex items-center justify-between gap-3 text-[11px] text-[var(--sahay-muted)]">
            <span>
              {Number(message?.count || 0) > 0
                ? `${message.count} matching profile${message.count === 1 ? "" : "s"}`
                : "Grounded response"}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 hover:text-[var(--sahay-heading)] transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-[var(--sahay-success)]" /> : <Copy className="w-3 h-3" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
