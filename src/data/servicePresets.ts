import {
  si1password,
  siApplearcade,
  siApplemusic,
  siAppletv,
  siBitwarden,
  siClaude,
  siCloudflare,
  siCrunchyroll,
  siDeezer,
  siDiscord,
  siDropbox,
  siDuolingo,
  siEvernote,
  siExpressvpn,
  siFigma,
  siGithub,
  siGithubcopilot,
  siGoogle,
  siGooglecloud,
  siGoogledrive,
  siGoogleplay,
  siGrab,
  siGrammarly,
  siHbomax,
  siHeadspace,
  siIcloud,
  siLinear,
  siMeta,
  siNetflix,
  siNordvpn,
  siNotion,
  siObsidian,
  siParamountplus,
  siPatreon,
  siPlaystation,
  siProton,
  siSoundcloud,
  siSpotify,
  siSteam,
  siStrava,
  siSurfshark,
  siTelegram,
  siTidal,
  siTiktok,
  siTodoist,
  siTrello,
  siTwitch,
  siWhatsapp,
  siX,
  siYoutube,
  siZoom,
} from "simple-icons";

export interface ServiceLogoPreset {
  id: string;
  name: string;
  label: string;
  bg: string;
  fg: string;
  svgPath: string;
}

function fromSimpleIcon(
  id: string,
  name: string,
  icon: { path: string; hex: string },
  options?: { label?: string; bg?: string; fg?: string }
): ServiceLogoPreset {
  return {
    id,
    name,
    label: options?.label ?? name,
    bg: options?.bg ?? `#${icon.hex}`,
    fg: options?.fg ?? "#FFFFFF",
    svgPath: icon.path,
  };
}

export const SERVICE_LOGO_PRESETS: readonly ServiceLogoPreset[] = [
  fromSimpleIcon("spotify", "Spotify", siSpotify),
  fromSimpleIcon("youtube", "YouTube Premium", siYoutube, { label: "YouTube" }),
  fromSimpleIcon("netflix", "Netflix", siNetflix),
  fromSimpleIcon("google-one", "Google One", siGoogle, { label: "Google One", bg: "#4285F4" }),
  fromSimpleIcon("apple-music", "Apple Music", siApplemusic),
  fromSimpleIcon("icloud", "iCloud+", siIcloud, { bg: "#0A84FF" }),
  fromSimpleIcon("apple-tv", "Apple TV+", siAppletv, { bg: "#1A2130" }),
  fromSimpleIcon("apple-arcade", "Apple Arcade", siApplearcade, { label: "Arcade", bg: "#1A2130" }),
  fromSimpleIcon("claude", "Claude", siClaude, { bg: "#D97757" }),
  fromSimpleIcon("max", "Max", siHbomax, { bg: "#002BE7" }),
  fromSimpleIcon("paramount", "Paramount+", siParamountplus, { bg: "#0064FF" }),
  fromSimpleIcon("crunchyroll", "Crunchyroll", siCrunchyroll),
  fromSimpleIcon("figma", "Figma", siFigma, { bg: "#1E1E1E" }),
  fromSimpleIcon("notion", "Notion", siNotion, { bg: "#1A2130" }),
  fromSimpleIcon("dropbox", "Dropbox", siDropbox),
  fromSimpleIcon("github", "GitHub", siGithub, { bg: "#24292F" }),
  fromSimpleIcon("github-copilot", "GitHub Copilot", siGithubcopilot, { label: "Copilot", bg: "#24292F" }),
  fromSimpleIcon("google-drive", "Google Drive", siGoogledrive, { label: "Drive", bg: "#34A853" }),
  fromSimpleIcon("google-play", "Google Play", siGoogleplay, { label: "Play Pass", bg: "#01875F" }),
  fromSimpleIcon("google-cloud", "Google Cloud", siGooglecloud, { label: "Cloud", bg: "#4285F4" }),
  fromSimpleIcon("duolingo", "Duolingo", siDuolingo),
  fromSimpleIcon("playstation", "PlayStation Plus", siPlaystation, { label: "PS Plus", bg: "#003087" }),
  fromSimpleIcon("steam", "Steam", siSteam, { bg: "#171A21" }),
  fromSimpleIcon("discord", "Discord Nitro", siDiscord, { label: "Discord" }),
  fromSimpleIcon("twitch", "Twitch", siTwitch),
  fromSimpleIcon("patreon", "Patreon", siPatreon, { bg: "#141414" }),
  fromSimpleIcon("soundcloud", "SoundCloud", siSoundcloud),
  fromSimpleIcon("tidal", "TIDAL", siTidal, { bg: "#111111" }),
  fromSimpleIcon("deezer", "Deezer", siDeezer, { bg: "#A238FF" }),
  fromSimpleIcon("grammarly", "Grammarly", siGrammarly),
  fromSimpleIcon("1password", "1Password", si1password),
  fromSimpleIcon("bitwarden", "Bitwarden", siBitwarden),
  fromSimpleIcon("nordvpn", "NordVPN", siNordvpn),
  fromSimpleIcon("expressvpn", "ExpressVPN", siExpressvpn),
  fromSimpleIcon("surfshark", "Surfshark", siSurfshark),
  fromSimpleIcon("proton", "Proton", siProton),
  fromSimpleIcon("grab", "GrabUnlimited", siGrab, { label: "Grab" }),
  fromSimpleIcon("zoom", "Zoom", siZoom),
  fromSimpleIcon("strava", "Strava", siStrava),
  fromSimpleIcon("headspace", "Headspace", siHeadspace),
  fromSimpleIcon("evernote", "Evernote", siEvernote),
  fromSimpleIcon("todoist", "Todoist", siTodoist),
  fromSimpleIcon("trello", "Trello", siTrello),
  fromSimpleIcon("obsidian", "Obsidian", siObsidian),
  fromSimpleIcon("linear", "Linear", siLinear),
  fromSimpleIcon("cloudflare", "Cloudflare", siCloudflare),
  fromSimpleIcon("telegram", "Telegram", siTelegram),
  fromSimpleIcon("whatsapp", "WhatsApp", siWhatsapp),
  fromSimpleIcon("tiktok", "TikTok", siTiktok, { bg: "#111111" }),
  fromSimpleIcon("meta", "Meta", siMeta),
  fromSimpleIcon("x", "X Premium", siX, { label: "X", bg: "#111111" }),
] as const;

export const PRESET_PREFIX = "preset:";

export function toPresetLogoData(id: string): string {
  return `${PRESET_PREFIX}${id}`;
}

export function getPresetByLogoData(logoData?: string | null): ServiceLogoPreset | null {
  if (!logoData || !logoData.startsWith(PRESET_PREFIX)) return null;
  const id = logoData.slice(PRESET_PREFIX.length);
  return SERVICE_LOGO_PRESETS.find((item) => item.id === id) ?? null;
}

const FALLBACK_CHART_COLORS = [
  "#6366F1",
  "#14B8A6",
  "#F59E0B",
  "#EC4899",
  "#0EA5E9",
  "#10B981",
  "#F97316",
  "#8B5CF6",
  "#EF4444",
] as const;

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0").slice(0, 6);
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = parseHexRgb(a);
  const [r2, g2, b2] = parseHexRgb(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

/** Returns a crisp display color for a plan's share bar segment. */
export function getPlanColor(name: string, logoData?: string | null): string {
  const preset = getPresetByLogoData(logoData);
  if (preset) return preset.bg;

  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % FALLBACK_CHART_COLORS.length;
  return FALLBACK_CHART_COLORS[index];
}

/** Ensures chart slices always have visually distinct colors even for similar brands. */
export function assignDistinctColors(
  items: { name: string; logoData?: string | null }[]
): string[] {
  const result: (string | null)[] = Array(items.length).fill(null);
  const used: string[] = [];

  // Pass 1: preserve distinct preferred brand colors first so collisions don't displace them.
  items.forEach((item, idx) => {
    const preferred = getPlanColor(item.name, item.logoData);
    const tooClose = used.some((existing) => colorDistance(existing, preferred) < 90);
    if (!tooClose) {
      result[idx] = preferred;
      used.push(preferred);
    }
  });

  // Pass 2: assign harmonious fallback colors to colliding items, avoiding all used hues.
  items.forEach((item, idx) => {
    if (result[idx] !== null) return;
    const preferred = getPlanColor(item.name, item.logoData);
    const candidate =
      FALLBACK_CHART_COLORS.find((paletteColor) =>
        used.every((existing) => colorDistance(existing, paletteColor) >= 90)
      ) ??
      FALLBACK_CHART_COLORS.find((paletteColor) => !used.includes(paletteColor)) ??
      preferred;
    result[idx] = candidate;
    used.push(candidate);
  });

  return result as string[];
}

/** Returns crisp white or dark ink for percentage labels placed inside a chart slice. */
export function contrastInkForHex(hex: string): "#FFFFFF" | "#111827" {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.42 ? "#111827" : "#FFFFFF";
}
