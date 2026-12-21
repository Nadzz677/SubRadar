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
  /** Verified official https:// subscription/account management page. */
  manageUrl?: string;
}

function fromSimpleIcon(
  id: string,
  name: string,
  icon: { path: string; hex: string },
  options?: { label?: string; bg?: string; fg?: string; manageUrl?: string }
): ServiceLogoPreset {
  return {
    id,
    name,
    label: options?.label ?? name,
    bg: options?.bg ?? `#${icon.hex}`,
    fg: options?.fg ?? "#FFFFFF",
    svgPath: icon.path,
    manageUrl: options?.manageUrl,
  };
}

export const SERVICE_LOGO_PRESETS: readonly ServiceLogoPreset[] = [
  fromSimpleIcon("spotify", "Spotify", siSpotify, {
    manageUrl: "https://www.spotify.com/account/overview/",
  }),
  fromSimpleIcon("youtube", "YouTube Premium", siYoutube, {
    label: "YouTube",
    manageUrl: "https://www.youtube.com/paid_memberships",
  }),
  fromSimpleIcon("netflix", "Netflix", siNetflix, {
    manageUrl: "https://www.netflix.com/cancelplan",
  }),
  fromSimpleIcon("google-one", "Google One", siGoogle, {
    label: "Google One",
    bg: "#4285F4",
    manageUrl: "https://one.google.com/settings",
  }),
  fromSimpleIcon("apple-music", "Apple Music", siApplemusic, {
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("icloud", "iCloud+", siIcloud, {
    bg: "#0A84FF",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("apple-tv", "Apple TV+", siAppletv, {
    bg: "#1A2130",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("apple-arcade", "Apple Arcade", siApplearcade, {
    label: "Arcade",
    bg: "#1A2130",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("claude", "Claude", siClaude, {
    bg: "#D97757",
    manageUrl: "https://claude.ai/",
  }),
  fromSimpleIcon("max", "Max", siHbomax, {
    bg: "#002BE7",
    manageUrl: "https://www.hbomax.com/subscription",
  }),
  fromSimpleIcon("paramount", "Paramount+", siParamountplus, {
    bg: "#0064FF",
    manageUrl: "https://www.paramountplus.com/account",
  }),
  fromSimpleIcon("crunchyroll", "Crunchyroll", siCrunchyroll, {
    manageUrl: "https://www.crunchyroll.com/acct/membership",
  }),
  fromSimpleIcon("figma", "Figma", siFigma, {
    bg: "#1E1E1E",
    manageUrl: "https://www.figma.com/@me/settings",
  }),
  fromSimpleIcon("notion", "Notion", siNotion, {
    bg: "#1A2130",
    manageUrl: "https://www.notion.so/",
  }),
  fromSimpleIcon("dropbox", "Dropbox", siDropbox, {
    manageUrl: "https://www.dropbox.com/account/plan",
  }),
  fromSimpleIcon("github", "GitHub", siGithub, {
    bg: "#24292F",
    manageUrl: "https://github.com/settings/billing",
  }),
  fromSimpleIcon("github-copilot", "GitHub Copilot", siGithubcopilot, {
    label: "Copilot",
    bg: "#24292F",
    manageUrl: "https://github.com/settings/billing",
  }),
  fromSimpleIcon("google-drive", "Google Drive", siGoogledrive, {
    label: "Drive",
    bg: "#34A853",
    manageUrl: "https://one.google.com/settings",
  }),
  fromSimpleIcon("google-play", "Google Play", siGoogleplay, {
    label: "Play Pass",
    bg: "#01875F",
    manageUrl: "https://play.google.com/store/account/subscriptions",
  }),
  fromSimpleIcon("google-cloud", "Google Cloud", siGooglecloud, { label: "Cloud", bg: "#4285F4" }),
  fromSimpleIcon("duolingo", "Duolingo", siDuolingo, {
    manageUrl: "https://www.duolingo.com/",
  }),
  fromSimpleIcon("playstation", "PlayStation Plus", siPlaystation, {
    label: "PS Plus",
    bg: "#003087",
    manageUrl: "https://store.playstation.com/",
  }),
  fromSimpleIcon("steam", "Steam", siSteam, {
    bg: "#171A21",
    manageUrl: "https://store.steampowered.com/account/subscriptions",
  }),
  fromSimpleIcon("discord", "Discord Nitro", siDiscord, {
    label: "Discord",
    manageUrl: "https://discord.com/channels/@me",
  }),
  fromSimpleIcon("twitch", "Twitch", siTwitch, {
    manageUrl: "https://www.twitch.tv/subscriptions",
  }),
  fromSimpleIcon("patreon", "Patreon", siPatreon, {
    bg: "#141414",
    manageUrl: "https://www.patreon.com/memberships",
  }),
  fromSimpleIcon("soundcloud", "SoundCloud", siSoundcloud, {
    manageUrl: "https://soundcloud.com/you/subscriptions",
  }),
  fromSimpleIcon("tidal", "TIDAL", siTidal, {
    bg: "#111111",
    manageUrl: "https://account.tidal.com/",
  }),
  fromSimpleIcon("deezer", "Deezer", siDeezer, {
    bg: "#A238FF",
    manageUrl: "https://www.deezer.com/",
  }),
  fromSimpleIcon("grammarly", "Grammarly", siGrammarly, {
    manageUrl: "https://account.grammarly.com/subscription",
  }),
  fromSimpleIcon("1password", "1Password", si1password, {
    manageUrl: "https://my.1password.com/",
  }),
  fromSimpleIcon("bitwarden", "Bitwarden", siBitwarden, {
    manageUrl: "https://vault.bitwarden.com/",
  }),
  fromSimpleIcon("nordvpn", "NordVPN", siNordvpn, {
    manageUrl: "https://my.nordaccount.com/",
  }),
  fromSimpleIcon("expressvpn", "ExpressVPN", siExpressvpn, {
    manageUrl: "https://www.expressvpn.com/subscriptions",
  }),
  fromSimpleIcon("surfshark", "Surfshark", siSurfshark, {
    manageUrl: "https://my.surfshark.com/",
  }),
  fromSimpleIcon("proton", "Proton", siProton, {
    manageUrl: "https://account.proton.me/",
  }),
  fromSimpleIcon("grab", "GrabUnlimited", siGrab, { label: "Grab" }),
  fromSimpleIcon("zoom", "Zoom", siZoom, {
    manageUrl: "https://zoom.us/billing",
  }),
  fromSimpleIcon("strava", "Strava", siStrava, {
    manageUrl: "https://www.strava.com/settings/billing",
  }),
  fromSimpleIcon("headspace", "Headspace", siHeadspace, {
    manageUrl: "https://www.headspace.com/subscription/manage",
  }),
  fromSimpleIcon("evernote", "Evernote", siEvernote),
  fromSimpleIcon("todoist", "Todoist", siTodoist, {
    manageUrl: "https://todoist.com/",
  }),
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
