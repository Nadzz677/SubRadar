import { useMemo, useState } from "react";
import { ImagePlus, Search, X } from "lucide-react";
import {
  SERVICE_LOGO_PRESETS,
  toPresetLogoData,
  type ServiceLogoPreset,
} from "../data/servicePresets";

interface LogoPickerModalProps {
  open: boolean;
  selectedLogoData: string | null;
  onSelectPreset: (preset: ServiceLogoPreset) => void;
  onChooseDevicePhoto: () => void;
  onClose: () => void;
}

export function LogoPickerModal({
  open,
  selectedLogoData,
  onSelectPreset,
  onChooseDevicePhoto,
  onClose,
}: LogoPickerModalProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SERVICE_LOGO_PRESETS;
    return SERVICE_LOGO_PRESETS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logo-picker-title"
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="modal-card-enter flex max-h-[82vh] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
        style={{ paddingBottom: "calc(16px + var(--safe-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 id="logo-picker-title" className="text-lg font-bold tracking-tight">
            Choose a Logo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close logo picker"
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
            placeholder="Search services..."
            className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
          />
        </label>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">
          {filtered.length > 0 ? (
            <div className="grid grid-cols-4 gap-2.5 pb-3">
              {filtered.map((preset) => {
                const isSelected = selectedLogoData === toPresetLogoData(preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset);
                      onClose();
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-colors ${
                      isSelected
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                        : "border-transparent hover:bg-[var(--color-surface-muted)]"
                    }`}
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-extrabold tracking-tight shadow-sm"
                      style={{ backgroundColor: preset.bg, color: preset.fg }}
                    >
                      {preset.shortLabel}
                    </div>
                    <span className="line-clamp-1 w-full text-[11px] font-medium text-[var(--color-text)]">
                      {preset.name.replace(" Premium", "").replace(" Unlimited", "").replace(" Game Pass", "").replace(" Plus", "+")}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
              No matching service found. You can pick a photo from your device below.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onChooseDevicePhoto();
          }}
          className="mt-2 flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-semibold text-[var(--color-text)]"
        >
          <ImagePlus size={18} className="text-[var(--color-accent)]" />
          Choose photo from device
        </button>
      </div>
    </div>
  );
}
