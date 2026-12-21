import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ImagePlus, Search, Shapes, X } from "lucide-react";
import {
  getPresetByLogoData,
  SERVICE_LOGO_PRESETS,
  toPresetLogoData,
  type ServiceLogoPreset,
} from "../data/servicePresets";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";

type PickerTab = "popular" | "gallery";
type IconCategory = "all" | "ai" | "media" | "cloud" | "dev" | "social";

const CATEGORY_CHIPS: readonly { key: IconCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ai", label: "AI" },
  { key: "media", label: "Media" },
  { key: "cloud", label: "Cloud" },
  { key: "dev", label: "Dev" },
  { key: "social", label: "Social" },
];

const CATEGORY_BY_ID: Record<string, Exclude<IconCategory, "all">> = {
  // AI
  chatgpt: "ai",
  gemini: "ai",
  claude: "ai",
  anthropic: "ai",
  perplexity: "ai",
  cursor: "ai",
  // Media & Audio
  spotify: "media",
  youtube: "media",
  "youtube-music": "media",
  netflix: "media",
  "apple-music": "media",
  "apple-tv": "media",
  "apple-arcade": "media",
  "apple-podcasts": "media",
  max: "media",
  paramount: "media",
  crunchyroll: "media",
  soundcloud: "media",
  tidal: "media",
  deezer: "media",
  audible: "media",
  substack: "media",
  medium: "media",
  patreon: "media",
  playstation: "media",
  steam: "media",
  twitch: "media",
  // Cloud & Productivity
  "google-one": "cloud",
  "google-drive": "cloud",
  "google-play": "cloud",
  "google-cloud": "cloud",
  icloud: "cloud",
  onedrive: "cloud",
  "microsoft-365": "cloud",
  dropbox: "cloud",
  notion: "cloud",
  figma: "cloud",
  framer: "cloud",
  webflow: "cloud",
  airtable: "cloud",
  miro: "cloud",
  raycast: "cloud",
  evernote: "cloud",
  todoist: "cloud",
  trello: "cloud",
  obsidian: "cloud",
  linear: "cloud",
  grammarly: "cloud",
  "1password": "cloud",
  bitwarden: "cloud",
  nordvpn: "cloud",
  expressvpn: "cloud",
  surfshark: "cloud",
  proton: "cloud",
  zoom: "cloud",
  // Dev & Hosting
  github: "dev",
  "github-copilot": "dev",
  gitlab: "dev",
  vercel: "dev",
  supabase: "dev",
  cloudflare: "dev",
  digitalocean: "dev",
  jetbrains: "dev",
  shopify: "dev",
  stripe: "dev",
  // Social & Everyday
  discord: "social",
  telegram: "social",
  whatsapp: "social",
  instagram: "social",
  tiktok: "social",
  meta: "social",
  x: "social",
  duolingo: "social",
  grab: "social",
  strava: "social",
  headspace: "social",
};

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
  const [category, setCategory] = useState<IconCategory>("all");
  const [query, setQuery] = useState("");

  useModalBackHandler(open, onClose);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SERVICE_LOGO_PRESETS.filter((item) => {
      if (category !== "all" && CATEGORY_BY_ID[item.id] !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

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
        className="modal-card-enter flex h-[76vh] max-h-[680px] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
        style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <h2 id="logo-picker-title" className="text-lg font-bold tracking-tight">
            Choose a Logo
          </h2>
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              onClose();
            }}
            aria-label="Close logo picker"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Logo source"
          className="mb-3 grid shrink-0 grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "popular"}
            onClick={() => {
              triggerHaptic();
              setTab("popular");
            }}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] ${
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
            onClick={() => {
              triggerHaptic();
              setTab("gallery");
            }}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] ${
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
            <label className="mb-2.5 flex min-h-[44px] shrink-0 items-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] px-3">
              <Search size={17} className="shrink-0 text-[var(--color-text-secondary)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search services..."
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
              className="mb-3 flex shrink-0 gap-1.5 overflow-x-auto pb-1"
              role="group"
              aria-label="Logo categories"
            >
              {CATEGORY_CHIPS.map((chip) => {
                const active = category === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic();
                      setCategory(chip.key);
                    }}
                    className={`min-h-[34px] shrink-0 rounded-full px-3 text-xs font-semibold transition-all active:scale-95 ${
                      active
                        ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                        : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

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
                          triggerHaptic();
                          onSelectPreset(preset);
                          onClose();
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition-all active:scale-[0.96] ${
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
                            <path d={preset.svgPath} fillRule={preset.fillRule} clipRule={preset.fillRule} />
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
                triggerHaptic();
                onClose();
                onChooseDevicePhoto();
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)] active:scale-[0.98]"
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
