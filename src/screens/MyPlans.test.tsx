import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MyPlans } from "./MyPlans";
import { addDaysToIsoDate, todayIsoLocal, type Plan } from "../types/subscription";

const SAMPLE_PLANS: Plan[] = [
  {
    id: "t1",
    name: "Example Music App",
    priceCents: 1099,
    currency: "USD",
    billingCycle: "monthly",
    status: "trial",
    nextChargeDate: addDaysToIsoDate(todayIsoLocal(), 1),
    reminderOffsetDays: 1,
    reminderEnabled: true,
    cancelUrl: null,
    logoData: null,
    notes: "",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "a1",
    name: "Spotify",
    priceCents: 1199,
    currency: "USD",
    billingCycle: "monthly",
    status: "active",
    nextChargeDate: addDaysToIsoDate(todayIsoLocal(), 5),
    reminderOffsetDays: 2,
    reminderEnabled: true,
    cancelUrl: null,
    logoData: null,
    notes: "",
    createdAt: "",
    updatedAt: "",
  },
  {
    id: "c1",
    name: "Streaming TV",
    priceCents: 1599,
    currency: "USD",
    billingCycle: "monthly",
    status: "canceled",
    nextChargeDate: addDaysToIsoDate(todayIsoLocal(), 10),
    reminderOffsetDays: 2,
    reminderEnabled: false,
    cancelUrl: null,
    logoData: null,
    notes: "",
    createdAt: "",
    updatedAt: "",
  },
];

describe("MyPlans screen", () => {
  it("shows amber trial pills only on trial rows and filters by status", () => {
    const onSelectPlan = vi.fn();
    render(<MyPlans plans={SAMPLE_PLANS} onSelectPlan={onSelectPlan} />);

    // All visible initially
    expect(screen.getByText("Example Music App")).toBeInTheDocument();
    expect(screen.getByText("Spotify")).toBeInTheDocument();
    expect(screen.getByText("Streaming TV")).toBeInTheDocument();
    expect(screen.getAllByText(/^Trial ·/)).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Trials" }));
    expect(screen.getByText("Example Music App")).toBeInTheDocument();
    expect(screen.queryByText("Spotify")).not.toBeInTheDocument();
    expect(screen.queryByText("Streaming TV")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Active" }));
    expect(screen.getByText("Spotify")).toBeInTheDocument();
    expect(screen.queryByText("Example Music App")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Canceled" }));
    expect(screen.getByText("Streaming TV")).toBeInTheDocument();
    expect(screen.queryByText("Spotify")).not.toBeInTheDocument();
  });

  it("combines case-insensitive search with active filter chips", () => {
    render(<MyPlans plans={SAMPLE_PLANS} onSelectPlan={vi.fn()} />);

    const search = screen.getByPlaceholderText("Search apps...");
    fireEvent.change(search, { target: { value: "SPOT" } });
    expect(screen.getByText("Spotify")).toBeInTheDocument();
    expect(screen.queryByText("Example Music App")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Trials" }));
    expect(
      screen.getByText("No plans match your search or filter.")
    ).toBeInTheDocument();
  });

  it("shows empty prompt when there are no plans saved", () => {
    render(<MyPlans plans={[]} onSelectPlan={vi.fn()} />);
    expect(
      screen.getByText("Your saved plans will appear here. Tap + Add to get started.")
    ).toBeInTheDocument();
  });
});
