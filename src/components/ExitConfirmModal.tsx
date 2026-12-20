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
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-[2px]"
      onClick={onStay}
    >
      <div
        className="modal-card-enter w-full max-w-sm rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-left shadow-[var(--shadow-nav)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="exit-dialog-title" className="text-[15.5px] font-bold tracking-tight">
              Leave SubRadar?
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-[var(--color-text-secondary)]">
              Your plans stay safe on this phone.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onStay}
              className="min-h-[40px] rounded-xl bg-[var(--color-surface-muted)] px-3.5 text-xs font-semibold text-[var(--color-text)]"
            >
              Stay
            </button>
            <button
              type="button"
              onClick={onExit}
              className="min-h-[40px] rounded-xl bg-[var(--color-danger)] px-3.5 text-xs font-semibold text-white"
            >
              Exit
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
