import {
  Camera,
  Cloud,
  CreditCard,
  Music,
  Sparkles,
  Tv,
  AudioLines,
} from "lucide-react";
import { getPresetByLogoData } from "../data/servicePresets";
import type { PlanStatus } from "../types/subscription";

interface ServiceAvatarProps {
  name: string;
  logoData?: string | null;
  status?: PlanStatus;
  size?: "sm" | "md" | "lg" | "xl";
}

function pickIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("spotify")) return AudioLines;
  if (lower.includes("music") || lower.includes("audio")) return Music;
  if (lower.includes("photo") || lower.includes("camera") || lower.includes("adobe")) return Camera;
  if (lower.includes("icloud") || lower.includes("cloud") || lower.includes("dropbox") || lower.includes("google one")) return Cloud;
  if (lower.includes("chatgpt") || lower.includes("claude") || lower.includes("ai") || lower.includes("gemini")) return Sparkles;
  if (lower.includes("tv") || lower.includes("netflix") || lower.includes("disney") || lower.includes("stream") || lower.includes("youtube")) return Tv;
  return CreditCard;
}

export function ServiceAvatar({
  name,
  logoData,
  status = "active",
  size = "md",
}: ServiceAvatarProps) {
  const dims =
    size === "xl"
      ? "h-20 w-20 rounded-full"
      : size === "lg"
      ? "h-16 w-16 rounded-2xl"
      : size === "sm"
      ? "h-10 w-10 rounded-xl"
      : "h-12 w-12 rounded-2xl";
  const iconSize = size === "xl" ? 34 : size === "lg" ? 30 : size === "sm" ? 20 : 24;

  const preset = getPresetByLogoData(logoData);
  if (preset) {
    return (
      <div
        className={`${dims} flex shrink-0 items-center justify-center border border-white/10 shadow-sm`}
        style={{ backgroundColor: preset.bg, color: preset.fg }}
        aria-label={`${preset.name} logo`}
      >
        <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} fill="currentColor" aria-hidden="true">
          <path d={preset.svgPath} fillRule={preset.fillRule} clipRule={preset.fillRule} />
        </svg>
      </div>
    );
  }

  if (logoData) {
    return (
      <img
        src={logoData}
        alt={`${name} logo`}
        className={`${dims} shrink-0 border border-[var(--color-border)] object-cover`}
      />
    );
  }

  const Icon = pickIcon(name);
  const tintClass =
    status === "trial"
      ? "bg-[var(--color-trial-soft)] text-[var(--color-trial)]"
      : status === "canceled"
      ? "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
      : "bg-[var(--color-surface-muted)] text-[var(--color-text)]";

  return (
    <div
      className={`${dims} ${tintClass} flex shrink-0 items-center justify-center`}
      aria-hidden="true"
    >
      <Icon size={iconSize - 2} strokeWidth={1.85} />
    </div>
  );
}
