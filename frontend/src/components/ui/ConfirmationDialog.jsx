import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleDialogClose() {
    if (open) onCancel?.();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      closedby="any"
      onClose={handleDialogClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onCancel?.();
        }
      }}
      className="m-auto w-[min(420px,calc(100vw-2rem))] p-0"
    >
      <div className="sahay-card p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-[16px] font-semibold text-[var(--sahay-heading)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1 rounded-md text-[var(--sahay-muted)] hover:bg-[var(--sahay-surface-secondary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {description && (
          <p className="mt-2 text-[13px] text-[var(--sahay-muted)] leading-relaxed">{description}</p>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="sahay-btn-secondary px-3.5 py-2"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              destructive
                ? "px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[var(--sahay-danger)] text-white hover:opacity-90"
                : "sahay-btn-primary px-3.5 py-2"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
