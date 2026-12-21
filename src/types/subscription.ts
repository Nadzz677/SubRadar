export type Currency =
  | "USD"
  | "MYR"
  | "EUR"
  | "GBP"
  | "SGD"
  | "AUD"
  | "CAD"
  | "JPY"
  | "KRW"
  | "INR"
  | "IDR"
  | "PHP"
  | "THB";

export interface CurrencyMeta {
  code: Currency;
  symbol: string;
  label: string;
  name: string;
  zeroDecimal?: boolean;
}

export const CURRENCIES: readonly CurrencyMeta[] = [
  { code: "USD", symbol: "$", label: "USD ($)", name: "US Dollar" },
  { code: "MYR", symbol: "RM ", label: "MYR (RM)", name: "Malaysian Ringgit" },
  { code: "EUR", symbol: "€", label: "EUR (€)", name: "Euro" },
  { code: "GBP", symbol: "£", label: "GBP (£)", name: "British Pound" },
  { code: "SGD", symbol: "S$", label: "SGD (S$)", name: "Singapore Dollar" },
  { code: "AUD", symbol: "A$", label: "AUD (A$)", name: "Australian Dollar" },
  { code: "CAD", symbol: "C$", label: "CAD (C$)", name: "Canadian Dollar" },
  { code: "JPY", symbol: "¥", label: "JPY (¥)", name: "Japanese Yen", zeroDecimal: true },
  { code: "KRW", symbol: "₩", label: "KRW (₩)", name: "South Korean Won", zeroDecimal: true },
  { code: "INR", symbol: "₹", label: "INR (₹)", name: "Indian Rupee" },
  { code: "IDR", symbol: "Rp ", label: "IDR (Rp)", name: "Indonesian Rupiah", zeroDecimal: true },
  { code: "PHP", symbol: "₱", label: "PHP (₱)", name: "Philippine Peso" },
  { code: "THB", symbol: "฿", label: "THB (฿)", name: "Thai Baht" },
] as const;

export function getCurrencyMeta(code: Currency): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export type BillingCycle = "monthly" | "yearly";

export type PlanStatus = "trial" | "active" | "canceled";

export type ThemeMode =
  | "system"
  | "light"
  | "sage"
  | "lavender"
  | "ocean"
  | "dark"
  | "midnight"
  | "forest"
  | "espresso";

export interface ThemeOption {
  id: ThemeMode;
  label: string;
  group: "system" | "light" | "dark";
  swatchBg: string;
  swatchAccent: string;
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: "system", label: "Match phone", group: "system", swatchBg: "#FAF8F5", swatchAccent: "#11151E" },
  { id: "light", label: "Cream", group: "light", swatchBg: "#FAF8F5", swatchAccent: "#1E40AF" },
  { id: "sage", label: "Sage", group: "light", swatchBg: "#F3F6F4", swatchAccent: "#0F766E" },
  { id: "lavender", label: "Lavender", group: "light", swatchBg: "#F7F5FC", swatchAccent: "#6D28D9" },
  { id: "ocean", label: "Ocean", group: "light", swatchBg: "#F2F6FA", swatchAccent: "#0369A1" },
  { id: "dark", label: "Dark", group: "dark", swatchBg: "#11151E", swatchAccent: "#3B6EF5" },
  { id: "midnight", label: "Midnight", group: "dark", swatchBg: "#070A10", swatchAccent: "#60A5FA" },
  { id: "forest", label: "Forest", group: "dark", swatchBg: "#0E1613", swatchAccent: "#34D399" },
  { id: "espresso", label: "Espresso", group: "dark", swatchBg: "#171210", swatchAccent: "#E08B3A" },
] as const;

export function getThemeOption(theme: ThemeMode): ThemeOption {
  return THEME_OPTIONS.find((item) => item.id === theme) ?? THEME_OPTIONS[1];
}

export function resolveThemeAttribute(theme: ThemeMode, prefersDark: boolean): Exclude<ThemeMode, "system"> {
  if (theme === "system") {
    return prefersDark ? "dark" : "light";
  }
  return theme;
}

export interface Plan {
  id: string;
  name: string;
  /** Price stored in integer cents (e.g., 1099 = $10.99). Zero floating-point math. */
  priceCents: number;
  currency: Currency;
  billingCycle: BillingCycle;
  status: PlanStatus;
  /** ISO date formatted as YYYY-MM-DD. */
  nextChargeDate: string;
  /** Days before nextChargeDate to send a reminder (e.g., 0, 1, 2, 3, 7, or custom). */
  reminderOffsetDays: number;
  reminderEnabled: boolean;
  /** Optional https:// URL to the service's cancel page. */
  cancelUrl: string | null;
  /** Optional local image data URL (PNG, JPEG, WebP). */
  logoData: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertPlanInput {
  id?: string | null;
  name: string;
  priceCents: number;
  currency: Currency;
  billingCycle: BillingCycle;
  status: PlanStatus;
  nextChargeDate: string;
  reminderOffsetDays: number;
  reminderEnabled: boolean;
  cancelUrl?: string | null;
  logoData?: string | null;
  notes?: string;
}

export interface AppSettings {
  currency: Currency;
  theme: ThemeMode;
  defaultReminderOffsetDays: number;
  remindersEnabled: boolean;
  watchEndingTrials: boolean;
  onboardingCompleted: boolean;
}

export interface AlertHistoryEntry {
  id: string;
  planId: string;
  planName: string;
  scheduledFor: string;
  sentAt: string | null;
  status: "scheduled" | "sent" | "canceled" | "dismissed";
}

export interface ParsedReceiptDraft {
  name: string | null;
  priceCents: number | null;
  currency: Currency | null;
  billingCycle: BillingCycle | null;
  nextChargeDate: string | null;
  status: PlanStatus | null;
  warnings: string[];
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  settings: AppSettings;
  plans: Plan[];
  alertHistory: AlertHistoryEntry[];
}

export type AppRoute =
  | "welcome"
  | "home"
  | "plans"
  | "add"
  | "details"
  | "alerts"
  | "settings";

export const DEFAULT_SETTINGS: AppSettings = {
  currency: "USD",
  theme: "light",
  defaultReminderOffsetDays: 2,
  remindersEnabled: true,
  watchEndingTrials: true,
  onboardingCompleted: false,
};

/** Format integer cents into a display string without floating-point math. */
export function formatCents(priceCents: number, currency: Currency): string {
  const safeCents = Math.trunc(priceCents);
  const negative = safeCents < 0;
  const abs = Math.abs(safeCents);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  const meta = getCurrencyMeta(currency);
  const wholeFormatted = whole.toLocaleString("en-US");
  if (meta.zeroDecimal && rem === 0) {
    return `${negative ? "-" : ""}${meta.symbol}${wholeFormatted}`;
  }
  const fraction = String(rem).padStart(2, "0");
  return `${negative ? "-" : ""}${meta.symbol}${wholeFormatted}.${fraction}`;
}

/**
 * Sanitizes live user input for a decimal price field:
 * keeps only digits and a single decimal point, caps at 7 whole digits
 * and 2 decimal places, and prevents values like "6.....00" or "10.999".
 */
export function sanitizePriceInput(raw: string): string {
  const filtered = raw.replace(/[^0-9.]/g, "");
  if (!filtered) return "";

  const dotIndex = filtered.indexOf(".");
  if (dotIndex === -1) {
    const trimmed = filtered.replace(/^0+(?=\d)/, "");
    return trimmed.slice(0, 7);
  }

  const wholeRaw = filtered.slice(0, dotIndex);
  const fracRaw = filtered.slice(dotIndex + 1).replace(/\./g, "");
  const whole = wholeRaw === "" ? "0" : wholeRaw.replace(/^0+(?=\d)/, "").slice(0, 7);
  const frac = fracRaw.slice(0, 2);
  return `${whole}.${frac}`;
}

/** Parse a user price string (e.g., "10.99", "$10.99", "RM 29.9") into integer cents. */
export function parsePriceInputToCents(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/^(RM|MYR|S\$|SGD|A\$|AUD|C\$|CAD|US\$|USD|EUR|GBP|JPY|KRW|INR|IDR|Rp|PHP|THB|[$€£¥₩₹₱฿])\s*/i, "")
    .replace(/,/g, "");
  if (!cleaned) return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [wholePart, fracPart = ""] = cleaned.split(".");
  const whole = Number.parseInt(wholePart, 10);
  if (!Number.isFinite(whole) || whole < 0) return null;
  const frac = Number.parseInt(fracPart.padEnd(2, "0"), 10);
  const total = whole * 100 + frac;
  if (!Number.isSafeInteger(total) || total > 10_000_000_000) return null;
  return total;
}

/** Monthly equivalent in integer cents using integer rounding (no floating-point math). */
export function monthlyEquivalentCents(priceCents: number, cycle: BillingCycle): number {
  const safe = Math.max(0, Math.trunc(priceCents));
  if (cycle === "monthly") return safe;
  return Math.floor((safe + 6) / 12);
}

/** Yearly equivalent in integer cents using integer math. */
export function yearlyEquivalentCents(priceCents: number, cycle: BillingCycle): number {
  const safe = Math.max(0, Math.trunc(priceCents));
  return cycle === "yearly" ? safe : safe * 12;
}

/** Format total monthly cents from active plans matching the selected currency. */
export function calculateSpendingTotals(plans: Plan[], displayCurrency: Currency): {
  monthlyCents: number;
  yearlyCents: number;
  activeCount: number;
  endingSoonTrialsCount: number;
  otherCurrencyCount: number;
} {
  let monthlyCents = 0;
  let yearlyCents = 0;
  let activeCount = 0;
  let endingSoonTrialsCount = 0;
  let otherCurrencyCount = 0;

  for (const plan of plans) {
    if (plan.status === "canceled") continue;
    if (plan.status === "trial") {
      const days = daysUntilDate(plan.nextChargeDate);
      if (days <= 7) {
        endingSoonTrialsCount += 1;
      }
      continue;
    }
    activeCount += 1;
    if (plan.currency === displayCurrency) {
      monthlyCents += monthlyEquivalentCents(plan.priceCents, plan.billingCycle);
      yearlyCents += yearlyEquivalentCents(plan.priceCents, plan.billingCycle);
    } else {
      otherCurrencyCount += 1;
    }
  }

  return {
    monthlyCents,
    yearlyCents,
    activeCount,
    endingSoonTrialsCount,
    otherCurrencyCount,
  };
}

export function validateHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > 2048) return "Cancel link is too long.";
  if (/[\u0000-\u001F\u007F]/.test(trimmed) || /\s/.test(trimmed)) {
    return "Cancel link cannot contain spaces or control characters.";
  }
  if (!trimmed.startsWith("https://")) return "Cancel link must start with https://.";
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return "Cancel link cannot include embedded credentials.";
    }
    if (
      parsed.protocol !== "https:" ||
      !parsed.hostname.includes(".") ||
      parsed.hostname.startsWith(".") ||
      parsed.hostname.endsWith(".")
    ) {
      return "Please enter a valid https:// web address.";
    }
  } catch {
    return "Please enter a valid https:// web address.";
  }
  return null;
}

/** Verifies uploaded logo file magic bytes match its declared PNG, JPEG, or WebP MIME type. */
export function validateImageMagicBytes(buffer: ArrayBuffer, mimeType: string): boolean {
  const bytes = new Uint8Array(buffer);
  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  return false;
}

export function todayIsoLocal(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseIsoLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map((part) => Number.parseInt(part, 10));
  return new Date(y || 2026, (m || 1) - 1, d || 1, 9, 0, 0, 0);
}

export function addDaysToIsoDate(isoDate: string, deltaDays: number): string {
  const date = parseIsoLocalDate(isoDate);
  date.setDate(date.getDate() + deltaDays);
  return todayIsoLocal(date);
}

function daysInCalendarMonth(year: number, monthIndexZero: number): number {
  return new Date(year, monthIndexZero + 1, 0).getDate();
}

/** Adds whole calendar months while clamping month-end days (e.g., Jan 31 + 1 mo -> Feb 28/29). */
export function addMonthsToIsoDate(isoDate: string, deltaMonths: number): string {
  const [yRaw, mRaw, dRaw] = isoDate.split("-").map((part) => Number.parseInt(part, 10));
  const totalMonths = (yRaw || 2026) * 12 + ((mRaw || 1) - 1) + deltaMonths;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = ((totalMonths % 12) + 12) % 12;
  const maxDay = daysInCalendarMonth(targetYear, targetMonthIndex);
  const clampedDay = Math.min(dRaw || 1, maxDay);
  const month = String(targetMonthIndex + 1).padStart(2, "0");
  const day = String(clampedDay).padStart(2, "0");
  return `${targetYear}-${month}-${day}`;
}

/** Advances an ISO date by 1 billing cycle with calendar-accurate month-end clamping. */
export function advanceDateByCycle(isoDate: string, cycle: BillingCycle): string {
  return addMonthsToIsoDate(isoDate, cycle === "yearly" ? 12 : 1);
}

/** Advances an ISO date by whole cycles until it is on or after today (local). */
export function advanceDateToUpcoming(
  isoDate: string,
  cycle: BillingCycle,
  now: Date = new Date()
): string {
  const today = todayIsoLocal(now);
  if (isoDate >= today) return isoDate;
  const step = cycle === "yearly" ? 12 : 1;
  let count = 1;
  while (count <= 600) {
    const candidate = addMonthsToIsoDate(isoDate, step * count);
    if (candidate >= today) return candidate;
    count += 1;
  }
  return addMonthsToIsoDate(isoDate, step);
}

export function daysUntilDate(isoDate: string, now: Date = new Date()): number {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(
    parseIsoLocalDate(isoDate).getFullYear(),
    parseIsoLocalDate(isoDate).getMonth(),
    parseIsoLocalDate(isoDate).getDate()
  ).getTime();
  return Math.round((targetStart - todayStart) / 86_400_000);
}

export function formatTimeLeft(isoDate: string, now: Date = new Date()): string {
  const target = parseIsoLocalDate(isoDate);
  target.setHours(23, 59, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return "Ends today";
  const hours = Math.ceil(diffMs / 3_600_000);
  if (hours < 48) return `${hours}h left`;
  const days = Math.ceil(hours / 24);
  return `${days}d left`;
}

export function formatRelativeDue(isoDate: string, now: Date = new Date()): string {
  const days = daysUntilDate(isoDate, now);
  if (days < 0) return "Past due";
  if (days === 0) return "Due today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export interface SpendingShareItem {
  planId: string;
  name: string;
  logoData: string | null;
  monthlyCents: number;
  yearlyCents: number;
  amountCents: number;
  percent: number;
}

/** Integer-cent breakdown of every active plan matching the selected currency and period. */
export function calculateSpendingShares(
  plans: Plan[],
  displayCurrency: Currency,
  period: "monthly" | "yearly" = "monthly"
): SpendingShareItem[] {
  const eligible = plans
    .filter((p) => p.status === "active" && p.currency === displayCurrency)
    .map((p) => {
      const monthlyCents = monthlyEquivalentCents(p.priceCents, p.billingCycle);
      const yearlyCents = yearlyEquivalentCents(p.priceCents, p.billingCycle);
      const amountCents = period === "yearly" ? yearlyCents : monthlyCents;
      return {
        planId: p.id,
        name: p.name,
        logoData: p.logoData,
        monthlyCents,
        yearlyCents,
        amountCents,
      };
    })
    .filter((p) => p.amountCents > 0)
    .sort((a, b) => b.amountCents - a.amountCents || a.name.localeCompare(b.name));

  const totalCents = eligible.reduce((sum, item) => sum + item.amountCents, 0);
  if (totalCents === 0) return [];

  return eligible.map((item) => ({
    ...item,
    percent: Math.round((item.amountCents * 100) / totalCents),
  }));
}

export function formatShortDate(isoDate: string): string {
  const date = parseIsoLocalDate(isoDate);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatFullDate(isoDate: string): string {
  const date = parseIsoLocalDate(isoDate);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function reminderOffsetLabel(offsetDays: number): string {
  const safe = Math.max(0, Math.trunc(offsetDays));
  if (safe === 0) return "Same day";
  if (safe === 1) return "1 day before";
  if (safe === 7) return "1 week before";
  return `${safe} days before`;
}

export function centsToInputValue(priceCents: number, currency?: Currency): string {
  const safe = Math.max(0, Math.trunc(priceCents));
  const whole = Math.floor(safe / 100);
  const rem = safe % 100;
  if (currency && getCurrencyMeta(currency).zeroDecimal && rem === 0) {
    return `${whole}`;
  }
  const frac = String(rem).padStart(2, "0");
  return `${whole}.${frac}`;
}
