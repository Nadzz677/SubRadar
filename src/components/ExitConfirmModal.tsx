import { createPortal } from "react-dom";

interface ExitConfirmModalProps {
  open: boolean;
  onStay: () => void;
  onExit: () => void;
}

export function ExitConfirmModal({ open, onStay, onExit }: ExitConfirmModalProps) {
  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-dialog-title"
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6 backdrop-blur-[2px]"
      onClick={onStay}
    >
      <div
        className="modal-card-enter w-full max-w-xs rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center shadow-[var(--shadow-nav)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="exit-dialog-title" className="text-lg font-bold tracking-tight">
          Leave SubRadar?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Your saved plans and reminders stay safely on this phone.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onStay}
            className="min-h-[46px] rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] text-sm font-semibold text-[var(--color-text)]"
          >
            Stay
          </button>
          <button
            type="button"
            onClick={onExit}
            className="min-h-[46px] rounded-[var(--radius-control)] bg-[var(--color-danger)] text-sm font-semibold text-white"
          >
            Exit
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
