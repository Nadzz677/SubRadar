import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlanDetails } from "./PlanDetails";
import type { Plan } from "../types/subscription";

const BASE_PLAN: Plan = {
  id: "p1",
  name: "Spotify",
  priceCents: 990,
  currency: "MYR",
  billingCycle: "monthly",
  status: "active",
  nextChargeDate: "2026-12-21",
  reminderOffsetDays: 2,
  reminderEnabled: true,
  cancelUrl: "https://www.spotify.com/account/overview/",
  logoData: "preset:spotify",
  notes: "",
  createdAt: "",
  updatedAt: "",
};

describe("PlanDetails screen", () => {
  it("shows Mark Renewed (+1 mo / +1 yr) for active plans and triggers rollover", async () => {
    const onAdvanceCycle = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(
      <PlanDetails
        plan={BASE_PLAN}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        onMarkCanceled={vi.fn().mockResolvedValue(undefined)}
        onAdvanceCycle={onAdvanceCycle}
        onResumePlan={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onToggleReminder={vi.fn().mockResolvedValue(undefined)}
      />
    );

    const renewBtn = screen.getByRole("button", { name: /Mark Renewed \(\+1 mo\)/i });
    fireEvent.click(renewBtn);
    await waitFor(() => {
      expect(onAdvanceCycle).toHaveBeenCalledWith(BASE_PLAN);
      expect(renewBtn).not.toBeDisabled();
    });
    expect(screen.queryByRole("button", { name: /Resume Plan/i })).not.toBeInTheDocument();

    rerender(
      <PlanDetails
        plan={{ ...BASE_PLAN, billingCycle: "yearly" }}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        onMarkCanceled={vi.fn().mockResolvedValue(undefined)}
        onAdvanceCycle={onAdvanceCycle}
        onResumePlan={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onToggleReminder={vi.fn().mockResolvedValue(undefined)}
      />
    );
    expect(screen.getByRole("button", { name: /Mark Renewed \(\+1 yr\)/i })).toBeInTheDocument();
  });

  it("shows Resume Plan for canceled plans and triggers resume handler", async () => {
    const canceledPlan: Plan = {
      ...BASE_PLAN,
      status: "canceled",
      reminderEnabled: false,
    };
    const onResumePlan = vi.fn().mockResolvedValue(undefined);

    render(
      <PlanDetails
        plan={canceledPlan}
        onBack={vi.fn()}
        onEdit={vi.fn()}
        onMarkCanceled={vi.fn().mockResolvedValue(undefined)}
        onAdvanceCycle={vi.fn().mockResolvedValue(undefined)}
        onResumePlan={onResumePlan}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onToggleReminder={vi.fn().mockResolvedValue(undefined)}
      />
    );

    const resumeBtn = screen.getByRole("button", { name: /Resume Plan/i });
    fireEvent.click(resumeBtn);
    await waitFor(() => {
      expect(onResumePlan).toHaveBeenCalledWith(canceledPlan);
      expect(resumeBtn).not.toBeDisabled();
    });
    expect(screen.queryByRole("button", { name: /Mark Renewed/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Mark as Canceled/i })).not.toBeInTheDocument();
    const reminderSwitch = screen.getByRole("switch", { name: "Toggle plan reminder" });
    expect(reminderSwitch).toBeDisabled();
  });

  it("displays cancel link details inside the info card and shows Not added when empty", () => {
    const onEdit = vi.fn();
    const { rerender } = render(
      <PlanDetails
        plan={BASE_PLAN}
        onBack={vi.fn()}
        onEdit={onEdit}
        onMarkCanceled={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onToggleReminder={vi.fn().mockResolvedValue(undefined)}
      />
    );

    expect(screen.getByText("Cancel Link")).toBeInTheDocument();
    expect(screen.getByText("www.spotify.com/account/overview")).toBeInTheDocument();

    rerender(
      <PlanDetails
        plan={{ ...BASE_PLAN, cancelUrl: null }}
        onBack={vi.fn()}
        onEdit={onEdit}
        onMarkCanceled={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onToggleReminder={vi.fn().mockResolvedValue(undefined)}
      />
    );

    const notAdded = screen.getByRole("button", { name: /Cancel Link.*Not added/i });
    fireEvent.click(notAdded);
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
