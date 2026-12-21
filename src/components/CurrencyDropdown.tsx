import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";
import { CURRENCIES, getCurrencyMeta, type Currency } from "../types/subscription";

interface CurrencyDropdownProps {
  id?: string;
  value: Currency;
  onChange: (currency: Currency) => void;
  fullWidth?: boolean;
}

export function CurrencyDropdown({
  id = "currency-picker",
  value,
  onChange,
  fullWidth = false,
}: CurrencyDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = getCurrencyMeta(value);

  useModalBackHandler(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.symbol.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <>
      <button
        type="button"
        id={id}
        aria-label="Currency"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          triggerHaptic();
          setQuery("");
          setOpen(true);
        }}
        className={`flex items-center justify-between gap-2 text-sm font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98] ${
          fullWidth
            ? "min-h-[48px] w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5"
            : "min-h-[40px] rounded-xl bg-[var(--color-surface-muted)] px-3"
        }`}
      >
        <span className="truncate">{current.label}</span>
        <ChevronDown
          size={15}
          className="shrink-0 text-[var(--color-text-secondary)]"
          aria-hidden="true"
        />
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="currency-picker-title"
            className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          >
            <div
              className="modal-card-enter flex max-h-[80vh] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
              style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 id="currency-picker-title" className="text-lg font-bold tracking-tight">
                  Choose Currency
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close currency picker"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                >
                  <X size={18} />
                </button>
              </div>

              <label className="mb-3 flex min-h-[44px] items-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] px-3">
                <Search size={17} className="shrink-0 text-[var(--color-text-secondary)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search currency..."
                  className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-border)]/70 text-[var(--color-text-secondary)]"
                  >
                    <X size={13} />
                  </button>
                )}
              </label>

              <div
                role="listbox"
                aria-label="Currency options"
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5"
              >
                {filtered.length > 0 ? (
                  <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)]">
                    {filtered.map((item) => {
                      const selected = item.code === value;
                      return (
                        <button
                          key={item.code}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            triggerHaptic();
                            onChange(item.code);
                            setOpen(false);
                          }}
                          className={`flex min-h-[54px] w-full items-center gap-3 px-3.5 text-left transition-all active:scale-[0.99] ${
                            selected
                              ? "bg-[var(--color-accent-soft)] text-[var(--color-text)]"
                              : "hover:bg-[var(--color-surface-muted)]/60"
                          }`}
                        >
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface)] text-xs font-bold text-[var(--color-accent)] shadow-sm ring-1 ring-[var(--color-border)]"
                            aria-hidden="true"
                          >
                            {item.symbol.trim()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {item.name}
                            </span>
                            <span className="block text-xs text-[var(--color-text-secondary)]">
                              {item.code}
                            </span>
                          </span>
                          {selected && (
                            <Check
                              size={18}
                              className="shrink-0 text-[var(--color-accent)]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
                    No matching currency found.
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
