import { fireEvent, render, screen } from "@testing-library/react";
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

describe("Home screen", () => {
  it("shows only Monthly/Yearly on plan rows without Past due labels", () => {
    render(
      <Home
        plans={PLANS}
        settings={DEFAULT_SETTINGS}
        onSelectPlan={vi.fn()}
        onCancelPlan={vi.fn()}
        onAddPlan={vi.fn()}
      />
    );

    expect(screen.queryByText(/Past due/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("Monthly")).toHaveLength(2);
  });

  it("toggles between Monthly/Yearly totals and Bar/Pie chart views", () => {
    render(
      <Home
        plans={PLANS}
        settings={DEFAULT_SETTINGS}
        onSelectPlan={vi.fn()}
        onCancelPlan={vi.fn()}
        onAddPlan={vi.fn()}
      />
    );

    expect(screen.getByText("$33.89")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yr" }));
    expect(screen.getByText("Yearly spending")).toBeInTheDocument();
    expect(screen.getByText("$406.68")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pie chart view" }));
    expect(screen.getByRole("img", { name: "Spending pie chart" })).toBeInTheDocument();
    expect(screen.getByText("$287.88")).toBeInTheDocument();
    expect(screen.getByText("71%")).toBeInTheDocument();
    expect(screen.getByText("29%")).toBeInTheDocument();
  });
});
