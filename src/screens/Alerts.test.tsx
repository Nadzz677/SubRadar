import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Alerts } from "./Alerts";
import { DEFAULT_SETTINGS, type AlertHistoryEntry, type Plan } from "../types/subscription";

function makePlan(id: string, name: string, nextChargeDate: string, offset = 7): Plan {
  return {
    id,
    name,
    priceCents: 990,
    currency: "MYR",
    billingCycle: "monthly",
    status: "active",
    nextChargeDate,
    reminderOffsetDays: offset,
    reminderEnabled: true,
    cancelUrl: null,
    logoData: null,
    notes: "",
    createdAt: "",
    updatedAt: "",
  };
}

describe("Alerts screen", () => {
  const now = new Date(2026, 11, 21, 1, 50, 0);

  it("hides past charges and groups Due Soon and Upcoming reminders accurately", () => {
    const plans: Plan[] = [
      makePlan("p-past", "OneDrive", "2026-12-01", 7),
      makePlan("p-soon", "Google AI Pro", "2026-12-21", 7),
      makePlan("p-later", "Cloud Box", "2027-01-15", 2),
    ];
    const history: AlertHistoryEntry[] = [
      { id: "a-1", planId: "p-past", planName: "OneDrive", scheduledFor: "2026-11-24T09:00:00", sentAt: null, status: "scheduled" },
      { id: "a-2", planId: "p-soon", planName: "Google AI Pro", scheduledFor: "2026-12-14T09:00:00", sentAt: null, status: "scheduled" },
      { id: "a-3", planId: "p-later", planName: "Cloud Box", scheduledFor: "2027-01-13T09:00:00", sentAt: null, status: "scheduled" },
    ];

    render(
      <Alerts
        plans={plans}
        alertHistory={history}
        onSelectPlan={vi.fn()}
        onDismissAlert={vi.fn().mockResolvedValue(undefined)}
        onClearHistory={vi.fn().mockResolvedValue(undefined)}
        now={now}
      />
    );

    expect(screen.queryByText("Past Due")).not.toBeInTheDocument();
    expect(screen.queryByText("OneDrive")).not.toBeInTheDocument();
    expect(screen.getByText("Due Soon")).toBeInTheDocument();
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    expect(screen.getByText("1 due soon")).toBeInTheDocument();
    expect(screen.getByText("Charges today · 1 wk before")).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
  });

  it("opens full alert history modal and clears history after confirmation", async () => {
    const onDismissAlert = vi.fn().mockResolvedValue(undefined);
    const onClearHistory = vi.fn().mockResolvedValue(undefined);
    const plans: Plan[] = [
      makePlan("p-1", "OneDrive", "2026-12-01", 7),
      makePlan("p-2", "Spotify", "2026-12-21", 7),
    ];
    const history: AlertHistoryEntry[] = [
      { id: "a-1", planId: "p-1", planName: "OneDrive", scheduledFor: "2026-11-24T09:00:00", sentAt: null, status: "dismissed" },
      { id: "a-2", planId: "p-2", planName: "Spotify", scheduledFor: "2026-12-14T09:00:00", sentAt: null, status: "scheduled" },
    ];

    render(
      <Alerts
        plans={plans}
        alertHistory={history}
        onSelectPlan={vi.fn()}
        onDismissAlert={onDismissAlert}
        onClearHistory={onClearHistory}
        now={now}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Mark Spotify alert read" }));
    expect(onDismissAlert).toHaveBeenCalledWith("a-2");

    fireEvent.click(screen.getByRole("button", { name: /View all \(1\)/i }));
    expect(screen.getByRole("dialog", { name: /Alert History/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear History" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    await waitFor(() => {
      expect(onClearHistory).toHaveBeenCalledTimes(1);
    });
  });

  it("shows paused state when global reminders are turned off in Settings", () => {
    const plans: Plan[] = [makePlan("p-soon", "Google AI Pro", "2026-12-21", 7)];
    render(
      <Alerts
        plans={plans}
        alertHistory={[]}
        settings={{ ...DEFAULT_SETTINGS, remindersEnabled: false }}
        onSelectPlan={vi.fn()}
        onDismissAlert={vi.fn().mockResolvedValue(undefined)}
        onClearHistory={vi.fn().mockResolvedValue(undefined)}
        now={now}
      />
    );

    expect(screen.getByText("Reminders are paused")).toBeInTheDocument();
    expect(screen.queryByText("Google AI Pro")).not.toBeInTheDocument();
  });
});
