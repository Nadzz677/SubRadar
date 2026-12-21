import { describe, expect, it } from "vitest";
import {
  assignDistinctColors,
  contrastInkForHex,
  SERVICE_LOGO_PRESETS,
} from "../data/servicePresets";
import {
  addDaysToIsoDate,
  addMonthsToIsoDate,
  advanceDateByCycle,
  advanceDateToUpcoming,
  calculateSpendingShares,
  calculateSpendingTotals,
  centsToInputValue,
  daysUntilDate,
  formatCents,
  formatRelativeDue,
  formatTimeLeft,
  monthlyEquivalentCents,
  parsePriceInputToCents,
  reminderOffsetLabel,
  sanitizePriceInput,
  todayIsoLocal,
  validateHttpsUrl,
  validateImageMagicBytes,
  yearlyEquivalentCents,
  type Plan,
} from "./subscription";

function makePlan(overrides: Partial<Plan>): Plan {
  return {
    id: overrides.id ?? "p-1",
    name: overrides.name ?? "Example",
    priceCents: overrides.priceCents ?? 1000,
    currency: overrides.currency ?? "USD",
    billingCycle: overrides.billingCycle ?? "monthly",
    status: overrides.status ?? "active",
    nextChargeDate: overrides.nextChargeDate ?? addDaysToIsoDate(todayIsoLocal(), 3),
    reminderOffsetDays: overrides.reminderOffsetDays ?? 2,
    reminderEnabled: overrides.reminderEnabled ?? true,
    cancelUrl: overrides.cancelUrl ?? null,
    logoData: overrides.logoData ?? null,
    notes: overrides.notes ?? "",
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
  };
}

describe("integer-cent money math", () => {
  it("avoids floating-point drift (0.10 + 0.20 === 0.30)", () => {
    const a = parsePriceInputToCents("0.10");
    const b = parsePriceInputToCents("0.20");
    expect(a).toBe(10);
    expect(b).toBe(20);
    expect((a ?? 0) + (b ?? 0)).toBe(30);
    expect(formatCents((a ?? 0) + (b ?? 0), "USD")).toBe("$0.30");
  });

  it("calculates monthly and yearly equivalents with integer rounding", () => {
    expect(monthlyEquivalentCents(12000, "yearly")).toBe(1000);
    expect(monthlyEquivalentCents(1000, "yearly")).toBe(83);
    expect(yearlyEquivalentCents(1099, "monthly")).toBe(13188);
    expect(yearlyEquivalentCents(5999, "yearly")).toBe(5999);
  });

  it("excludes canceled and trial plans from active spending totals", () => {
    const plans: Plan[] = [
      makePlan({ id: "1", priceCents: 1099, status: "active", billingCycle: "monthly" }),
      makePlan({ id: "2", priceCents: 12000, status: "active", billingCycle: "yearly" }),
      makePlan({ id: "3", priceCents: 9999, status: "canceled" }),
      makePlan({
        id: "4",
        priceCents: 499,
        status: "trial",
        nextChargeDate: addDaysToIsoDate(todayIsoLocal(), 2),
      }),
      makePlan({
        id: "5",
        priceCents: 1590,
        currency: "MYR",
        status: "active",
      }),
    ];

    const totals = calculateSpendingTotals(plans, "USD");
    expect(totals.monthlyCents).toBe(2099); // $10.99 + ($120/12 = $10.00)
    expect(totals.yearlyCents).toBe(25188); // 2099 * 12
    expect(totals.activeCount).toBe(3); // excludes canceled + trial
    expect(totals.endingSoonTrialsCount).toBe(1);
    expect(totals.otherCurrencyCount).toBe(1); // MYR plan counted separately
  });

  it("formats USD, MYR, EUR, GBP, SGD, and zero-decimal JPY accurately", () => {
    expect(formatCents(4897, "USD")).toBe("$48.97");
    expect(formatCents(2990, "MYR")).toBe("RM 29.90");
    expect(formatCents(1250, "EUR")).toBe("€12.50");
    expect(formatCents(999, "GBP")).toBe("£9.99");
    expect(formatCents(1890, "SGD")).toBe("S$18.90");
    expect(formatCents(150000, "JPY")).toBe("¥1,500");
    expect(formatCents(150050, "JPY")).toBe("¥1,500.50");
    expect(centsToInputValue(150000, "JPY")).toBe("1500");
    expect(centsToInputValue(150050, "JPY")).toBe("1500.50");
    expect(centsToInputValue(150000, "USD")).toBe("1500.00");
    expect(centsToInputValue(5000000, "IDR")).toBe("50000");
    expect(centsToInputValue(120000, "KRW")).toBe("1200");
  });

  it("parses valid price inputs and rejects invalid strings", () => {
    expect(parsePriceInputToCents("10.99")).toBe(1099);
    expect(parsePriceInputToCents("$10.99")).toBe(1099);
    expect(parsePriceInputToCents("RM 29.9")).toBe(2990);
    expect(parsePriceInputToCents("1,200.50")).toBe(120050);
    expect(parsePriceInputToCents("")).toBeNull();
    expect(parsePriceInputToCents("-5.00")).toBeNull();
    expect(parsePriceInputToCents("10.999")).toBeNull();
    expect(parsePriceInputToCents("abc")).toBeNull();
  });

  it("sanitizes illogical live price typing cleanly", () => {
    expect(sanitizePriceInput("6.....00")).toBe("6.00");
    expect(sanitizePriceInput("10.999")).toBe("10.99");
    expect(sanitizePriceInput(".99")).toBe("0.99");
    expect(sanitizePriceInput("007")).toBe("7");
    expect(sanitizePriceInput("0.50")).toBe("0.50");
    expect(sanitizePriceInput("12a.3b4c5")).toBe("12.34");
    expect(sanitizePriceInput("abc")).toBe("");
  });
});

describe("date, reminder, and URL helpers", () => {
  it("rolls across month-end, leap year, and year-end cleanly", () => {
    expect(addDaysToIsoDate("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDaysToIsoDate("2024-03-01", -1)).toBe("2024-02-29");
    expect(addDaysToIsoDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysUntilDate("2026-12-24", new Date(2026, 11, 20))).toBe(4);
  });

  it("advances billing cycles with month-end and leap-year clamping", () => {
    expect(addMonthsToIsoDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToIsoDate("2024-01-31", 1)).toBe("2024-02-29");
    expect(advanceDateByCycle("2026-12-15", "monthly")).toBe("2027-01-15");
    expect(advanceDateByCycle("2024-02-29", "yearly")).toBe("2025-02-28");
    expect(
      advanceDateToUpcoming("2026-08-31", "monthly", new Date(2026, 11, 21))
    ).toBe("2026-12-31");
    expect(
      advanceDateToUpcoming("2027-02-10", "monthly", new Date(2026, 11, 21))
    ).toBe("2027-02-10");
  });

  it("validates every preset official manageUrl as safe https:// and uses dark icon tiles", () => {
    const presetsWithUrl = SERVICE_LOGO_PRESETS.filter((p) => p.manageUrl);
    expect(presetsWithUrl.length).toBeGreaterThanOrEqual(50);
    for (const preset of presetsWithUrl) {
      expect(validateHttpsUrl(preset.manageUrl ?? "")).toBeNull();
    }
    for (const preset of SERVICE_LOGO_PRESETS) {
      expect(preset.bg).toBe("#121212");
      expect(preset.fg).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    const ids = new Set(SERVICE_LOGO_PRESETS.map((p) => p.id));
    expect(ids.has("chatgpt")).toBe(true);
    expect(ids.has("gemini")).toBe(true);
    expect(ids.has("onedrive")).toBe(true);
    expect(ids.has("microsoft-365")).toBe(true);
    expect(ids.has("perplexity")).toBe(true);
    expect(ids.has("cursor")).toBe(true);
  });

  it("formats time-left labels deterministically", () => {
    const now = new Date(2026, 11, 20, 12, 0, 0);
    expect(formatTimeLeft("2026-12-19", now)).toBe("Ends today");
    expect(formatTimeLeft("2026-12-21", now)).toBe("36h left");
    expect(formatTimeLeft("2026-12-26", now)).toBe("7d left");
    expect(formatRelativeDue("2026-12-19", now)).toBe("Past due");
    expect(formatRelativeDue("2026-12-20", now)).toBe("Due today");
    expect(formatRelativeDue("2026-12-21", now)).toBe("Tomorrow");
    expect(formatRelativeDue("2026-12-25", now)).toBe("In 5 days");
  });

  it("calculates spending share percentages sorted largest-first for monthly and yearly", () => {
    const plans: Plan[] = [
      makePlan({ id: "1", name: "Spotify", priceCents: 990, currency: "MYR", status: "active" }),
      makePlan({ id: "2", name: "Google One", priceCents: 2399, currency: "MYR", status: "active" }),
      makePlan({ id: "3", name: "Canceled Plan", priceCents: 5000, currency: "MYR", status: "canceled" }),
      makePlan({ id: "4", name: "USD Plan", priceCents: 1000, currency: "USD", status: "active" }),
      makePlan({ id: "5", name: "Domain", priceCents: 1000, currency: "MYR", billingCycle: "yearly", status: "active" }),
    ];

    const monthlyShares = calculateSpendingShares(plans, "MYR", "monthly");
    expect(monthlyShares).toHaveLength(3);
    expect(monthlyShares[0].name).toBe("Google One");
    expect(monthlyShares[0].amountCents).toBe(2399);
    expect(monthlyShares[2].name).toBe("Domain");
    expect(monthlyShares[2].amountCents).toBe(83);

    const yearlyShares = calculateSpendingShares(plans, "MYR", "yearly");
    expect(yearlyShares).toHaveLength(3);
    expect(yearlyShares[0].amountCents).toBe(28788);
    expect(yearlyShares[1].amountCents).toBe(11880);
    expect(yearlyShares[2].amountCents).toBe(1000); // exact yearly price, not 83 * 12 = 996
  });

  it("assigns distinct colors to similar blue services and chooses readable slice ink", () => {
    const colors = assignDistinctColors([
      { name: "Google AI Pro", logoData: "preset:google-one" },
      { name: "Microsoft OneDrive", logoData: "preset:icloud" },
      { name: "Spotify", logoData: "preset:spotify" },
    ]);
    expect(colors[0]).not.toBe(colors[1]);
    expect(colors[2]).toBe("#1ED760");
    expect(contrastInkForHex("#111827")).toBe("#FFFFFF");
    expect(contrastInkForHex("#FEF3C7")).toBe("#111827");
  });

  it("formats custom reminder offsets and enforces https:// URLs", () => {
    expect(reminderOffsetLabel(0)).toBe("Same day");
    expect(reminderOffsetLabel(1)).toBe("1 day before");
    expect(reminderOffsetLabel(3)).toBe("3 days before");
    expect(reminderOffsetLabel(7)).toBe("1 week before");
    expect(reminderOffsetLabel(14)).toBe("14 days before");

    expect(validateHttpsUrl("https://netflix.com/cancel")).toBeNull();
    expect(validateHttpsUrl("http://netflix.com/cancel")).not.toBeNull();
    expect(validateHttpsUrl("javascript:alert(1)")).not.toBeNull();
    expect(validateHttpsUrl("file:///etc/passwd")).not.toBeNull();
    expect(validateHttpsUrl("data:text/html,<script>alert(1)</script>")).not.toBeNull();
    expect(validateHttpsUrl("https://netflix.com/\r\nSet-Cookie:a=b")).not.toBeNull();
    expect(validateHttpsUrl("https://user:pass@netflix.com/cancel")).not.toBeNull();
    expect(validateHttpsUrl("https://bad host.com")).not.toBeNull();
  });

  it("verifies PNG, JPEG, and WebP magic-byte headers and rejects spoofed bytes", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]).buffer;
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer;
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]).buffer;
    const svgDisguised = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'>").buffer;

    expect(validateImageMagicBytes(png, "image/png")).toBe(true);
    expect(validateImageMagicBytes(jpeg, "image/jpeg")).toBe(true);
    expect(validateImageMagicBytes(webp, "image/webp")).toBe(true);
    expect(validateImageMagicBytes(svgDisguised, "image/png")).toBe(false);
    expect(validateImageMagicBytes(png, "image/jpeg")).toBe(false);
  });
});
