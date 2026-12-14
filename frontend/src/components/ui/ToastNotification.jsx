import { AnimatePresence, motion as Motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";
import { useSaas } from "../../context/SaasContext";

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  info: Info,
};

const ICON_COLORS = {
  success: "text-[var(--sahay-success)]",
  warning: "text-[var(--sahay-warning)]",
  danger: "text-[var(--sahay-danger)]",
  info: "text-[var(--sahay-info)]",
};

export function ToastNotification() {
  const { toasts, dismissToast } = useSaas();

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.variant] || Info;
          const color = ICON_COLORS[toast.variant] || ICON_COLORS.info;
          return (
            <Motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto sahay-card p-3.5 shadow-lg flex items-start gap-3"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${color}`} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-[var(--sahay-heading)]">{toast.title}</p>
                {toast.description && (
                  <p className="text-[12px] text-[var(--sahay-muted)] mt-0.5">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded text-[var(--sahay-muted)] hover:text-[var(--sahay-heading)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </Motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
