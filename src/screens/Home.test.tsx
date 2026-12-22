import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Home } from "./Home";
import { DEFAULT_SETTINGS, type Plan } from "../types/subscription";

const PLANS: Plan[] = [
  {
    id: "p1",
    name: "Google One",
    priceCents: 2399,
    currency: "USD",
    billingCycle: "monthly",
    status: "active",
    nextChargeDate: "2026-12-01",
    reminderOffsetDays: 2,
    reminderEnabled: true,
    cancelUrl: null,
    logoData: "preset:google-one",
    notes: "",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "p2",
    name: "Spotify",
    priceCents: 990,
    currency: "USD",
    billingCycle: "monthly",
    status: "active",
    nextChargeDate: "2026-12-07",
    reminderOffsetDays: 2,
    reminderEnabled: true,
    cancelUrl: null,
    logoData: "preset:spotify",
    notes: "",
    createdAt: "",
    updatedAt: "",
  },
];

const USD_SETTINGS = { ...DEFAULT_SETTINGS, currency: "USD" as const };

describe("Home screen", () => {
  it("shows only Monthly/Yearly on plan rows without Past due labels", () => {
    render(
      <Home
        plans={PLANS}
        settings={USD_SETTINGS}
        onSelectPlan={vi.fn()}
        onCancelPlan={vi.fn()}
        onAddPlan={vi.fn()}
      />
    );

    expect(screen.queryByText(/Past due/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("Monthly").length).toBeGreaterThanOrEqual(2);
  });

  it("toggles between Monthly/Yearly totals and Bar/Pie chart views with exact yearly cents", () => {
    const mixedPlans: Plan[] = [
      ...PLANS,
      {
        id: "p3",
        name: "Annual Domain",
        priceCents: 1000, // $10.00/yr exact (not 83 * 12 = $9.96)
        currency: "USD",
        billingCycle: "yearly",
        status: "active",
        nextChargeDate: "2027-06-01",
        reminderOffsetDays: 2,
        reminderEnabled: true,
        cancelUrl: null,
        logoData: null,
        notes: "",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "p4",
        name: "ChatGPT",
        priceCents: 2000,
        currency: "USD",
        billingCycle: "monthly",
        status: "active",
        nextChargeDate: "2026-12-15",
        reminderOffsetDays: 2,
        reminderEnabled: true,
        cancelUrl: null,
        logoData: null,
        notes: "",
        createdAt: "",
        updatedAt: "",
      },
      {
        id: "p5",
        name: "OneDrive",
        priceCents: 450,
        currency: "USD",
        billingCycle: "monthly",
        status: "active",
        nextChargeDate: "2026-12-20",
        reminderOffsetDays: 2,
        reminderEnabled: true,
        cancelUrl: null,
        logoData: null,
        notes: "",
        createdAt: "",
        updatedAt: "",
      },
    ];

    render(
      <Home
        plans={mixedPlans}
        settings={USD_SETTINGS}
        onSelectPlan={vi.fn()}
        onCancelPlan={vi.fn()}
        onAddPlan={vi.fn()}
      />
    );

    // Every plan is listed by name with NO "Other" bucket
    expect(screen.queryByText("Other")).not.toBeInTheDocument();
    expect(screen.getAllByText("Google One").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Spotify").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Annual Domain").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("ChatGPT").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("OneDrive").length).toBeGreaterThanOrEqual(1);

    // Switch to Yearly via full-word toggle outside card
    fireEvent.click(screen.getByRole("button", { name: "Yearly" }));
    expect(screen.getByText("Yearly spending")).toBeInTheDocument();
    // 2399*12 + 990*12 + 1000 + 2000*12 + 450*12 = 28788 + 11880 + 1000 + 24000 + 5400 = 71068 ($710.68)
    expect(screen.getByText("$710.68")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pie chart view" }));
    expect(screen.getByRole("img", { name: "Spending pie chart" })).toBeInTheDocument();
    // Exact yearly amounts displayed in Pie legend matching Yearly insight
    expect(screen.queryByText("Other")).not.toBeInTheDocument();
    expect(screen.getByText("$287.88")).toBeInTheDocument();
    expect(screen.getAllByText("$10.00")).toHaveLength(2); // pie legend + Coming Up Next row
    expect(screen.getByText("$240.00")).toBeInTheDocument();
    expect(screen.getByText("$118.80")).toBeInTheDocument();
    expect(screen.getByText("$54.00")).toBeInTheDocument();
  });

  it("shows See all link, multi-currency hint, and past-renewal update prompt", async () => {
    const onViewAllPlans = vi.fn();
    const onOpenSettings = vi.fn();
    const onRolloverPastPlans = vi.fn().mockResolvedValue(undefined);
    const manyPlans: Plan[] = Array.from({ length: 7 }, (_, i) => ({
      ...PLANS[0],
      id: `mp-${i}`,
      name: `Plan ${i + 1}`,
      currency: i === 6 ? "MYR" : "USD",
      nextChargeDate: i === 0 ? "2020-01-01" : "2027-06-01",
    }));

    render(
      <Home
        plans={manyPlans}
        settings={USD_SETTINGS}
        onSelectPlan={vi.fn()}
        onCancelPlan={vi.fn()}
        onAddPlan={vi.fn()}
        onViewAllPlans={onViewAllPlans}
        onOpenSettings={onOpenSettings}
        onRolloverPastPlans={onRolloverPastPlans}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /See all \(7\)/i }));
    expect(onViewAllPlans).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /1 active plan in MYR not included/i }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);

    const updateBtn = screen.getByRole("button", { name: "Update dates" });
    fireEvent.click(updateBtn);
    await waitFor(() => {
      expect(onRolloverPastPlans).toHaveBeenCalledTimes(1);
      expect(updateBtn).not.toBeDisabled();
    });
    expect(onRolloverPastPlans).toHaveBeenCalledWith([manyPlans[0]]);
  });
});
