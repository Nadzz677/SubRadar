export type Currency = "USD" | "MYR";

export type BillingCycle = "monthly" | "yearly";

export type PlanStatus = "trial" | "active" | "canceled";

export type ThemeMode = "light" | "dark";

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
  /** Optional local image data URL or bundled asset path. */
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
  status: "scheduled" | "sent" | "canceled";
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

/** Format integer cents into a display string without floating-point math. */
export function formatCents(priceCents: number, currency: Currency): string {
  const safeCents = Math.trunc(priceCents);
  const negative = safeCents < 0;
  const abs = Math.abs(safeCents);
  const whole = Math.floor(abs / 100);
  const fraction = String(abs % 100).padStart(2, "0");
  const symbol = currency === "MYR" ? "RM " : "$";
  return `${negative ? "-" : ""}${symbol}${whole}.${fraction}`;
}
