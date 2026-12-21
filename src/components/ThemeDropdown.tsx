import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";
import {
  getThemeOption,
  THEME_OPTIONS,
  type ThemeMode,
  type ThemeOption,
} from "../types/subscription";

interface ThemeDropdownProps {
  value: ThemeMode;
  onChange: (theme: ThemeMode) => void;
}

function ThemeSwatch({ option, size = 16 }: { option: ThemeOption; size?: number }) {
  return (
    <span
      className="relative inline-flex shrink-0 overflow-hidden rounded-full border border-black/15"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="h-full w-1/2" style={{ backgroundColor: option.swatchBg }} />
      <span className="h-full w-1/2" style={{ backgroundColor: option.swatchAccent }} />
    </span>
  );
}

const GROUPS: { key: ThemeOption["group"]; label: string }[] = [
  { key: "system", label: "Automatic" },
  { key: "light", label: "Light" },
  { key: "dark", label: "Dark" },
];

export function ThemeDropdown({ value, onChange }: ThemeDropdownProps) {
  const [open, setOpen] = useState(false);
  const current = getThemeOption(value);

  useModalBackHandler(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        id="settings-theme"
        aria-label="Theme"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          triggerHaptic();
          setOpen(true);
        }}
        className="flex min-h-[40px] items-center gap-2 rounded-xl bg-[var(--color-surface-muted)] px-3 text-sm font-semibold text-[var(--color-text)] transition-transform active:scale-[0.97]"
      >
        <ThemeSwatch option={current} size={16} />
        <span>{current.label}</span>
        <ChevronDown
          size={15}
          className="text-[var(--color-text-secondary)]"
          aria-hidden="true"
        />
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-picker-title"
            className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <div
              className="modal-card-enter flex max-h-[80vh] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
              style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 id="theme-picker-title" className="text-lg font-bold tracking-tight">
                  Choose a Theme
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close theme picker"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                role="listbox"
                aria-label="Theme options"
                className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain pr-0.5"
              >
                {GROUPS.map((group) => {
                  const items = THEME_OPTIONS.filter((opt) => opt.group === group.key);
                  return (
                    <div key={group.key} className="space-y-1.5">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                        {group.label}
                      </p>
                      <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)]">
                        {items.map((option) => {
                          const selected = option.id === value;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                triggerHaptic();
                                onChange(option.id);
                                setOpen(false);
                              }}
                              className={`flex min-h-[50px] w-full items-center gap-3 px-3.5 text-left transition-all active:scale-[0.99] ${
                                selected
                                  ? "bg-[var(--color-accent-soft)] text-[var(--color-text)]"
                                  : "hover:bg-[var(--color-surface-muted)]/60"
                              }`}
                            >
                              <ThemeSwatch option={option} size={22} />
                              <span className="flex-1 text-sm font-semibold">
                                {option.label}
                              </span>
                              {selected && (
                                <Check
                                  size={18}
                                  className="text-[var(--color-accent)]"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
