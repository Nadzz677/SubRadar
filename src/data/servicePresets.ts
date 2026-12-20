export interface ServiceLogoPreset {
  id: string;
  name: string;
  shortLabel: string;
  bg: string;
  fg: string;
}

export const SERVICE_LOGO_PRESETS: readonly ServiceLogoPreset[] = [
  { id: "spotify", name: "Spotify", shortLabel: "Sp", bg: "#1DB954", fg: "#FFFFFF" },
  { id: "youtube", name: "YouTube Premium", shortLabel: "YT", bg: "#FF0000", fg: "#FFFFFF" },
  { id: "netflix", name: "Netflix", shortLabel: "N", bg: "#E50914", fg: "#FFFFFF" },
  { id: "google-one", name: "Google One", shortLabel: "G1", bg: "#4285F4", fg: "#FFFFFF" },
  { id: "apple-music", name: "Apple Music", shortLabel: "AM", bg: "#FA243C", fg: "#FFFFFF" },
  { id: "icloud", name: "iCloud+", shortLabel: "iC", bg: "#0A84FF", fg: "#FFFFFF" },
  { id: "apple-tv", name: "Apple TV+", shortLabel: "tv", bg: "#1A2130", fg: "#FFFFFF" },
  { id: "chatgpt", name: "ChatGPT", shortLabel: "AI", bg: "#10A37F", fg: "#FFFFFF" },
  { id: "claude", name: "Claude", shortLabel: "Cl", bg: "#D97757", fg: "#FFFFFF" },
  { id: "disney-plus", name: "Disney+", shortLabel: "D+", bg: "#113CCF", fg: "#FFFFFF" },
  { id: "prime-video", name: "Prime Video", shortLabel: "PV", bg: "#00A8E1", fg: "#FFFFFF" },
  { id: "max", name: "Max", shortLabel: "M", bg: "#002BE7", fg: "#FFFFFF" },
  { id: "hulu", name: "Hulu", shortLabel: "hu", bg: "#1CE783", fg: "#0B1F14" },
  { id: "crunchyroll", name: "Crunchyroll", shortLabel: "CR", bg: "#F47521", fg: "#FFFFFF" },
  { id: "adobe", name: "Adobe", shortLabel: "Aa", bg: "#E1251B", fg: "#FFFFFF" },
  { id: "canva", name: "Canva", shortLabel: "Ca", bg: "#00C4CC", fg: "#FFFFFF" },
  { id: "figma", name: "Figma", shortLabel: "Fi", bg: "#A259FF", fg: "#FFFFFF" },
  { id: "notion", name: "Notion", shortLabel: "N", bg: "#2B2B2B", fg: "#FFFFFF" },
  { id: "microsoft-365", name: "Microsoft 365", shortLabel: "M3", bg: "#0078D4", fg: "#FFFFFF" },
  { id: "dropbox", name: "Dropbox", shortLabel: "Db", bg: "#0061FF", fg: "#FFFFFF" },
  { id: "github", name: "GitHub", shortLabel: "GH", bg: "#24292F", fg: "#FFFFFF" },
  { id: "duolingo", name: "Duolingo", shortLabel: "Du", bg: "#58CC02", fg: "#FFFFFF" },
  { id: "playstation", name: "PlayStation Plus", shortLabel: "PS", bg: "#003087", fg: "#FFFFFF" },
  { id: "xbox", name: "Xbox Game Pass", shortLabel: "XB", bg: "#107C10", fg: "#FFFFFF" },
  { id: "linkedin", name: "LinkedIn", shortLabel: "in", bg: "#0A66C2", fg: "#FFFFFF" },
  { id: "grammarly", name: "Grammarly", shortLabel: "G", bg: "#15C39A", fg: "#FFFFFF" },
  { id: "1password", name: "1Password", shortLabel: "1P", bg: "#0572EC", fg: "#FFFFFF" },
  { id: "nordvpn", name: "NordVPN", shortLabel: "NV", bg: "#4687FF", fg: "#FFFFFF" },
  { id: "grab", name: "GrabUnlimited", shortLabel: "Gr", bg: "#00B14F", fg: "#FFFFFF" },
  { id: "slack", name: "Slack", shortLabel: "Sl", bg: "#4A154B", fg: "#FFFFFF" },
  { id: "zoom", name: "Zoom", shortLabel: "Zm", bg: "#2D8CFF", fg: "#FFFFFF" },
  { id: "strava", name: "Strava", shortLabel: "St", bg: "#FC4C02", fg: "#FFFFFF" },
  { id: "calm", name: "Calm", shortLabel: "Ca", bg: "#2B82D9", fg: "#FFFFFF" },
  { id: "headspace", name: "Headspace", shortLabel: "HS", bg: "#F47D31", fg: "#FFFFFF" },
  { id: "kindle", name: "Kindle Unlimited", shortLabel: "KU", bg: "#FF9900", fg: "#1A2130" },
  { id: "proton", name: "Proton", shortLabel: "Pr", bg: "#6D4AFF", fg: "#FFFFFF" },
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
