import {
  si1password,
  siAirtable,
  siAnthropic,
  siApplearcade,
  siApplemusic,
  siApplepodcasts,
  siAppletv,
  siAudible,
  siBitwarden,
  siClaude,
  siCloudflare,
  siCrunchyroll,
  siCursor,
  siDeezer,
  siDigitalocean,
  siDiscord,
  siDropbox,
  siDuolingo,
  siEvernote,
  siExpressvpn,
  siFigma,
  siFramer,
  siGithub,
  siGithubcopilot,
  siGitlab,
  siGoogle,
  siGooglecloud,
  siGoogledrive,
  siGooglegemini,
  siGoogleplay,
  siGrab,
  siGrammarly,
  siHbomax,
  siHeadspace,
  siIcloud,
  siInstagram,
  siJetbrains,
  siLinear,
  siMedium,
  siMeta,
  siMiro,
  siNetflix,
  siNordvpn,
  siNotion,
  siObsidian,
  siParamountplus,
  siPatreon,
  siPerplexity,
  siPlaystation,
  siProton,
  siRaycast,
  siShopify,
  siSoundcloud,
  siSpotify,
  siSteam,
  siStrava,
  siStripe,
  siSubstack,
  siSupabase,
  siSurfshark,
  siTelegram,
  siTidal,
  siTiktok,
  siTodoist,
  siTrello,
  siTwitch,
  siVercel,
  siWebflow,
  siWhatsapp,
  siX,
  siYoutube,
  siYoutubemusic,
  siZoom,
} from "simple-icons";

export interface ServiceLogoPreset {
  id: string;
  name: string;
  label: string;
  /** Uniform sleek dark app-icon tile background (Spotify-style). */
  bg: string;
  /** Authentic brand color for the vector logo mark & chart slice. */
  fg: string;
  svgPath: string;
  /** Optional explicit color for Spending Bar/Pie charts (defaults to fg). */
  chartColor?: string;
  /** Optional SVG fill rule for layered paths (defaults to nonzero). */
  fillRule?: "nonzero" | "evenodd";
  /** Verified official https:// subscription/account management page. */
  manageUrl?: string;
}

const DARK_ICON_TILE = "#121212";

// Returns a crisp brand color visible on #121212 dark tiles (very dark hexes become white).
function visibleOnDarkTile(hex: string): string {
  const clean = hex.replace("#", "").trim();
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance < 0.14 ? "#FFFFFF" : `#${clean.toUpperCase()}`;
}

function fromSimpleIcon(
  id: string,
  name: string,
  icon: { path: string; hex: string },
  options?: { label?: string; fg?: string; chartColor?: string; manageUrl?: string }
): ServiceLogoPreset {
  const fg = options?.fg ?? visibleOnDarkTile(icon.hex);
  return {
    id,
    name,
    label: options?.label ?? name,
    bg: DARK_ICON_TILE,
    fg,
    chartColor: options?.chartColor ?? fg,
    svgPath: icon.path,
    manageUrl: options?.manageUrl,
  };
}

// Custom crisp geometric monochrome marks for services absent from simple-icons.
const CHATGPT_KNOT_PATH =
  "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z";

// Authentic twin-layer OneDrive cloud mark (back cloud + overlapping front cloud).
const ONEDRIVE_CLOUD_PATH =
  "M15.8 11.1c.2 0 .4 0 .6.1a4.7 4.7 0 0 0-9-1.2 4.1 4.1 0 0 0 .5 8.1h9.6a3.4 3.4 0 0 0 .3-6.8l-2-.2Zm-7.9 5.3a2.4 2.4 0 0 1-.4-4.7 3 3 0 0 1 5.6-1l.5 1.1 1.2.1a1.7 1.7 0 0 1-.1 3.4H7.9Z";

const MICROSOFT_GRID_PATH =
  "M2 2h9.5v9.5H2V2zm10.5 0H22v9.5h-9.5V2zM2 12.5h9.5V22H2v-9.5zm10.5 0H22V22h-9.5v-9.5z";

export const SERVICE_LOGO_PRESETS: readonly ServiceLogoPreset[] = [
  // Featured & Music / Video
  fromSimpleIcon("spotify", "Spotify", siSpotify, {
    fg: "#1ED760",
    manageUrl: "https://www.spotify.com/account/overview/",
  }),
  fromSimpleIcon("youtube", "YouTube Premium", siYoutube, {
    label: "YouTube",
    fg: "#FF0033",
    manageUrl: "https://www.youtube.com/paid_memberships",
  }),
  fromSimpleIcon("youtube-music", "YouTube Music", siYoutubemusic, {
    label: "YT Music",
    fg: "#FF0033",
    manageUrl: "https://www.youtube.com/paid_memberships",
  }),
  fromSimpleIcon("netflix", "Netflix", siNetflix, {
    fg: "#E50914",
    manageUrl: "https://www.netflix.com/cancelplan",
  }),
  fromSimpleIcon("apple-music", "Apple Music", siApplemusic, {
    fg: "#FA243C",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("apple-tv", "Apple TV+", siAppletv, {
    fg: "#FFFFFF",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("apple-arcade", "Apple Arcade", siApplearcade, {
    label: "Arcade",
    fg: "#FFFFFF",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  fromSimpleIcon("apple-podcasts", "Apple Podcasts", siApplepodcasts, {
    label: "Podcasts",
    fg: "#A855F7",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),

  // AI Assistants
  {
    id: "chatgpt",
    name: "ChatGPT",
    label: "ChatGPT",
    bg: DARK_ICON_TILE,
    fg: "#10A37F",
    chartColor: "#10A37F",
    svgPath: CHATGPT_KNOT_PATH,
    manageUrl: "https://chatgpt.com/",
  },
  fromSimpleIcon("gemini", "Google Gemini", siGooglegemini, {
    label: "Gemini",
    fg: "#A78BFA",
    manageUrl: "https://gemini.google.com/",
  }),
  fromSimpleIcon("claude", "Claude", siClaude, {
    fg: "#D97757",
    manageUrl: "https://claude.ai/",
  }),
  fromSimpleIcon("anthropic", "Anthropic", siAnthropic, {
    fg: "#E5A58A",
    manageUrl: "https://claude.ai/",
  }),
  fromSimpleIcon("perplexity", "Perplexity", siPerplexity, {
    fg: "#22D3EE",
    manageUrl: "https://www.perplexity.ai/",
  }),
  fromSimpleIcon("cursor", "Cursor", siCursor, {
    fg: "#FFFFFF",
    manageUrl: "https://www.cursor.com/",
  }),

  // Cloud & Productivity
  fromSimpleIcon("google-one", "Google One", siGoogle, {
    label: "Google One",
    fg: "#4285F4",
    manageUrl: "https://one.google.com/settings",
  }),
  fromSimpleIcon("google-drive", "Google Drive", siGoogledrive, {
    label: "Drive",
    fg: "#34A853",
    manageUrl: "https://one.google.com/settings",
  }),
  fromSimpleIcon("google-play", "Google Play", siGoogleplay, {
    label: "Play Pass",
    fg: "#34D399",
    manageUrl: "https://play.google.com/store/account/subscriptions",
  }),
  fromSimpleIcon("google-cloud", "Google Cloud", siGooglecloud, {
    label: "Cloud",
    fg: "#60A5FA",
  }),
  fromSimpleIcon("icloud", "iCloud+", siIcloud, {
    fg: "#3B82F6",
    manageUrl: "https://apps.apple.com/account/subscriptions",
  }),
  {
    id: "onedrive",
    name: "Microsoft OneDrive",
    label: "OneDrive",
    bg: DARK_ICON_TILE,
    fg: "#0078D4",
    chartColor: "#0078D4",
    fillRule: "evenodd",
    svgPath: ONEDRIVE_CLOUD_PATH,
    manageUrl: "https://account.microsoft.com/services",
  },
  {
    id: "microsoft-365",
    name: "Microsoft 365",
    label: "M365",
    bg: DARK_ICON_TILE,
    fg: "#38BDF8",
    chartColor: "#38BDF8",
    svgPath: MICROSOFT_GRID_PATH,
    manageUrl: "https://account.microsoft.com/services",
  },
  fromSimpleIcon("dropbox", "Dropbox", siDropbox, {
    fg: "#3B82F6",
    manageUrl: "https://www.dropbox.com/account/plan",
  }),
  fromSimpleIcon("notion", "Notion", siNotion, {
    fg: "#FFFFFF",
    manageUrl: "https://www.notion.so/",
  }),
  fromSimpleIcon("figma", "Figma", siFigma, {
    fg: "#F24E1E",
    manageUrl: "https://www.figma.com/@me/settings",
  }),
  fromSimpleIcon("framer", "Framer", siFramer, {
    fg: "#3B82F6",
    manageUrl: "https://www.framer.com/",
  }),
  fromSimpleIcon("webflow", "Webflow", siWebflow, {
    fg: "#4353FF",
    manageUrl: "https://webflow.com/",
  }),
  fromSimpleIcon("airtable", "Airtable", siAirtable, {
    fg: "#18BFFF",
    manageUrl: "https://airtable.com/",
  }),
  fromSimpleIcon("miro", "Miro", siMiro, {
    fg: "#FFD02F",
  }),
  fromSimpleIcon("raycast", "Raycast", siRaycast, {
    fg: "#FF6363",
    manageUrl: "https://www.raycast.com/",
  }),
  fromSimpleIcon("evernote", "Evernote", siEvernote, {
    fg: "#00A82D",
  }),
  fromSimpleIcon("todoist", "Todoist", siTodoist, {
    fg: "#E44332",
    manageUrl: "https://todoist.com/",
  }),
  fromSimpleIcon("trello", "Trello", siTrello, {
    fg: "#2684FF",
  }),
  fromSimpleIcon("obsidian", "Obsidian", siObsidian, {
    fg: "#A855F7",
  }),
  fromSimpleIcon("linear", "Linear", siLinear, {
    fg: "#818CF8",
  }),
  fromSimpleIcon("grammarly", "Grammarly", siGrammarly, {
    fg: "#15C39A",
    manageUrl: "https://account.grammarly.com/subscription",
  }),

  // Developer & Hosting
  fromSimpleIcon("github", "GitHub", siGithub, {
    fg: "#FFFFFF",
    manageUrl: "https://github.com/settings/billing",
  }),
  fromSimpleIcon("github-copilot", "GitHub Copilot", siGithubcopilot, {
    label: "Copilot",
    fg: "#FFFFFF",
    manageUrl: "https://github.com/settings/billing",
  }),
  fromSimpleIcon("gitlab", "GitLab", siGitlab, {
    fg: "#FC6D26",
    manageUrl: "https://gitlab.com/",
  }),
  fromSimpleIcon("vercel", "Vercel", siVercel, {
    fg: "#FFFFFF",
    manageUrl: "https://vercel.com/dashboard",
  }),
  fromSimpleIcon("supabase", "Supabase", siSupabase, {
    fg: "#3FCF8E",
    manageUrl: "https://supabase.com/dashboard",
  }),
  fromSimpleIcon("cloudflare", "Cloudflare", siCloudflare, {
    fg: "#F38020",
  }),
  fromSimpleIcon("digitalocean", "DigitalOcean", siDigitalocean, {
    label: "DigitalOcean",
    fg: "#0080FF",
    manageUrl: "https://cloud.digitalocean.com/",
  }),
  fromSimpleIcon("jetbrains", "JetBrains", siJetbrains, {
    fg: "#FE315D",
    manageUrl: "https://account.jetbrains.com/",
  }),
  fromSimpleIcon("shopify", "Shopify", siShopify, {
    fg: "#95BF47",
    manageUrl: "https://admin.shopify.com/",
  }),
  fromSimpleIcon("stripe", "Stripe", siStripe, {
    fg: "#7A73FF",
    manageUrl: "https://dashboard.stripe.com/",
  }),

  // Streaming, Reading & Audio
  fromSimpleIcon("max", "Max", siHbomax, {
    fg: "#60A5FA",
    manageUrl: "https://www.hbomax.com/subscription",
  }),
  fromSimpleIcon("paramount", "Paramount+", siParamountplus, {
    fg: "#0064FF",
    manageUrl: "https://www.paramountplus.com/account",
  }),
  fromSimpleIcon("crunchyroll", "Crunchyroll", siCrunchyroll, {
    fg: "#FF5E00",
    manageUrl: "https://www.crunchyroll.com/acct/membership",
  }),
  fromSimpleIcon("soundcloud", "SoundCloud", siSoundcloud, {
    fg: "#FF5500",
    manageUrl: "https://soundcloud.com/you/subscriptions",
  }),
  fromSimpleIcon("tidal", "TIDAL", siTidal, {
    fg: "#FFFFFF",
    manageUrl: "https://account.tidal.com/",
  }),
  fromSimpleIcon("deezer", "Deezer", siDeezer, {
    fg: "#A238FF",
    manageUrl: "https://www.deezer.com/",
  }),
  fromSimpleIcon("audible", "Audible", siAudible, {
    fg: "#F8991C",
    manageUrl: "https://www.audible.com/",
  }),
  fromSimpleIcon("substack", "Substack", siSubstack, {
    fg: "#FF6719",
    manageUrl: "https://substack.com/",
  }),
  fromSimpleIcon("medium", "Medium", siMedium, {
    fg: "#FFFFFF",
    manageUrl: "https://medium.com/",
  }),
  fromSimpleIcon("patreon", "Patreon", siPatreon, {
    fg: "#FFFFFF",
    manageUrl: "https://www.patreon.com/memberships",
  }),

  // Gaming & Social
  fromSimpleIcon("playstation", "PlayStation Plus", siPlaystation, {
    label: "PS Plus",
    fg: "#3B82F6",
    manageUrl: "https://store.playstation.com/",
  }),
  fromSimpleIcon("steam", "Steam", siSteam, {
    fg: "#66C0F4",
    manageUrl: "https://store.steampowered.com/account/subscriptions",
  }),
  fromSimpleIcon("discord", "Discord Nitro", siDiscord, {
    label: "Discord",
    fg: "#5865F2",
    manageUrl: "https://discord.com/channels/@me",
  }),
  fromSimpleIcon("twitch", "Twitch", siTwitch, {
    fg: "#9146FF",
    manageUrl: "https://www.twitch.tv/subscriptions",
  }),
  fromSimpleIcon("telegram", "Telegram", siTelegram, {
    fg: "#26A5E4",
  }),
  fromSimpleIcon("whatsapp", "WhatsApp", siWhatsapp, {
    fg: "#25D366",
  }),
  fromSimpleIcon("instagram", "Instagram", siInstagram, {
    fg: "#FF0069",
    manageUrl: "https://www.instagram.com/",
  }),
  fromSimpleIcon("tiktok", "TikTok", siTiktok, {
    fg: "#FFFFFF",
  }),
  fromSimpleIcon("meta", "Meta", siMeta, {
    fg: "#0082FB",
  }),
  fromSimpleIcon("x", "X Premium", siX, {
    label: "X",
    fg: "#FFFFFF",
  }),

  // Security, Wellness & Everyday
  fromSimpleIcon("1password", "1Password", si1password, {
    fg: "#3B82F6",
    manageUrl: "https://my.1password.com/",
  }),
  fromSimpleIcon("bitwarden", "Bitwarden", siBitwarden, {
    fg: "#3B82F6",
    manageUrl: "https://vault.bitwarden.com/",
  }),
  fromSimpleIcon("nordvpn", "NordVPN", siNordvpn, {
    fg: "#4687FF",
    manageUrl: "https://my.nordaccount.com/",
  }),
  fromSimpleIcon("expressvpn", "ExpressVPN", siExpressvpn, {
    fg: "#DA3940",
    manageUrl: "https://www.expressvpn.com/subscriptions",
  }),
  fromSimpleIcon("surfshark", "Surfshark", siSurfshark, {
    fg: "#1EBFBF",
    manageUrl: "https://my.surfshark.com/",
  }),
  fromSimpleIcon("proton", "Proton", siProton, {
    fg: "#8B5CF6",
    manageUrl: "https://account.proton.me/",
  }),
  fromSimpleIcon("duolingo", "Duolingo", siDuolingo, {
    fg: "#58CC02",
    manageUrl: "https://www.duolingo.com/",
  }),
  fromSimpleIcon("grab", "GrabUnlimited", siGrab, {
    label: "Grab",
    fg: "#00B14F",
  }),
  fromSimpleIcon("zoom", "Zoom", siZoom, {
    fg: "#2D8CFF",
    manageUrl: "https://zoom.us/billing",
  }),
  fromSimpleIcon("strava", "Strava", siStrava, {
    fg: "#FC4C02",
    manageUrl: "https://www.strava.com/settings/billing",
  }),
  fromSimpleIcon("headspace", "Headspace", siHeadspace, {
    fg: "#F47D31",
    manageUrl: "https://www.headspace.com/subscription/manage",
  }),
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

/** Returns a crisp display color for a plan's chart segment using its brand mark color. */
export function getPlanColor(name: string, logoData?: string | null): string {
  const preset = getPresetByLogoData(logoData);
  if (preset) {
    const color = preset.chartColor ?? preset.fg;
    // Keep pure white monochrome marks vivid inside spending charts.
    if (color.toUpperCase() !== "#FFFFFF") return color;
  }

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
