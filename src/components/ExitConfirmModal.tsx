import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";

interface ExitConfirmModalProps {
  open: boolean;
  onStay: () => void;
  onExit: () => void;
}

export function ExitConfirmModal({ open, onStay, onExit }: ExitConfirmModalProps) {
  useModalBackHandler(open, onStay);
  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-dialog-title"
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-5 backdrop-blur-[2px]"
      onClick={onStay}
    >
      <div
        className="modal-card-enter w-full max-w-[340px] rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-left shadow-[var(--shadow-nav)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <LogOut
            size={22}
            strokeWidth={2.25}
            className="shrink-0 text-[var(--color-danger)]"
            aria-hidden="true"
          />
          <h2
            id="exit-dialog-title"
            className="text-[19px] font-bold tracking-tight text-[var(--color-danger)]"
          >
            Leave SubRadar?
          </h2>
        </div>

        <div className="my-4 border-t border-[var(--color-border)]" aria-hidden="true" />

        <p className="text-[15px] leading-snug text-[var(--color-text)]">
          Are you sure you want to leave SubRadar?
        </p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onStay();
            }}
            className="min-h-[50px] shrink-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 text-[15px] font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98]"
          >
            Stay
          </button>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onExit();
            }}
            className="min-h-[50px] flex-1 rounded-2xl bg-[var(--color-danger)] text-[15px] font-bold text-white shadow-sm transition-transform active:scale-[0.98]"
          >
            Exit
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
