import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Search, Shapes, X } from "lucide-react";
import {
  getPresetByLogoData,
  SERVICE_LOGO_PRESETS,
  toPresetLogoData,
  type ServiceLogoPreset,
} from "../data/servicePresets";

type PickerTab = "popular" | "gallery";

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
  const [tab, setTab] = useState<PickerTab>("popular");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SERVICE_LOGO_PRESETS;
    return SERVICE_LOGO_PRESETS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const hasCustomPhoto = Boolean(selectedLogoData && !getPresetByLogoData(selectedLogoData));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="logo-picker-title"
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="modal-card-enter flex max-h-[82vh] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
        style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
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

        <div
          role="tablist"
          aria-label="Logo source"
          className="mb-3 grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "popular"}
            onClick={() => setTab("popular")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === "popular"
                ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            <Shapes size={14} />
            Popular Icons
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gallery"}
            onClick={() => setTab("gallery")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
              tab === "gallery"
                ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            <ImagePlus size={14} />
            From Gallery
          </button>
        </div>

        {tab === "popular" ? (
          <>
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
                <div className="grid grid-cols-4 gap-2 pb-2">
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
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition-colors ${
                          isSelected
                            ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                            : "border-transparent hover:bg-[var(--color-surface-muted)]"
                        }`}
                      >
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 shadow-sm"
                          style={{ backgroundColor: preset.bg, color: preset.fg }}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width={24}
                            height={24}
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d={preset.svgPath} />
                          </svg>
                        </div>
                        <span className="line-clamp-2 w-full text-[10.5px] font-medium leading-tight text-[var(--color-text)]">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 py-8 text-center">
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    No matching service found.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("gallery")}
                    className="min-h-[42px] rounded-full bg-[var(--color-accent-soft)] px-4 text-xs font-semibold text-[var(--color-accent)]"
                  >
                    Use a photo from gallery
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center space-y-4 py-6 text-center">
            {hasCustomPhoto && selectedLogoData ? (
              <img
                src={selectedLogoData}
                alt="Selected gallery logo"
                className="h-24 w-24 rounded-3xl border border-[var(--color-border)] object-cover shadow-[var(--shadow-card)]"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
                <ImagePlus size={32} strokeWidth={1.7} />
              </div>
            )}
            <div className="space-y-1">
              <p className="text-sm font-semibold">Pick a custom icon from your phone</p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Supports PNG, JPEG, or WebP images under 512 KB.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onChooseDevicePhoto();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)]"
            >
              <ImagePlus size={18} />
              Choose from Gallery
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
