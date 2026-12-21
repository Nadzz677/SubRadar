import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MyPlans, sortPlans } from "./MyPlans";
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

  it("sorts accurately by next charge, highest monthly-equivalent price, and name A-Z", () => {
    const mixed: Plan[] = [
      {
        ...SAMPLE_PLANS[1],
        id: "yearly-cheap-monthly",
        name: "Annual Cloud",
        priceCents: 12000, // $10.00/mo equivalent
        billingCycle: "yearly",
        status: "active",
        nextChargeDate: "2027-03-10",
      },
      {
        ...SAMPLE_PLANS[1],
        id: "monthly-expensive",
        name: "spotify",
        priceCents: 1599, // $15.99/mo equivalent
        billingCycle: "monthly",
        status: "active",
        nextChargeDate: "2027-02-01",
      },
      {
        ...SAMPLE_PLANS[2],
        id: "canceled-high",
        name: "Alpha Canceled",
        priceCents: 2500, // $25.00/mo
        billingCycle: "monthly",
        status: "canceled",
        nextChargeDate: "2026-01-01",
      },
    ];

    // Next charge: non-canceled sorted by date asc, canceled last
    expect(sortPlans(mixed, "next").map((p) => p.id)).toEqual([
      "monthly-expensive",
      "yearly-cheap-monthly",
      "canceled-high",
    ]);

    // Highest price: uses integer-cent monthly equivalent (2500 > 1599 > 1000)
    expect(sortPlans(mixed, "price").map((p) => p.id)).toEqual([
      "canceled-high",
      "monthly-expensive",
      "yearly-cheap-monthly",
    ]);

    // Name A-Z: case-insensitive alphabetical
    expect(sortPlans(mixed, "name").map((p) => p.id)).toEqual([
      "canceled-high",
      "yearly-cheap-monthly",
      "monthly-expensive",
    ]);

    // UI sort sheet changes visible order
    render(<MyPlans plans={mixed} onSelectPlan={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Sort plans" }));
    fireEvent.click(screen.getByRole("option", { name: /Name A–Z/i }));
    expect(screen.getByRole("button", { name: "Sort plans" })).toHaveTextContent("Name A–Z");
  });
});
