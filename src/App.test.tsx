import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { planNotificationId } from "./lib/notifications";
import {
  formatCents,
  monthlyEquivalentCents,
  parsePriceInputToCents,
  reminderOffsetLabel,
  validateHttpsUrl,
} from "./types/subscription";

describe("SubRadar money & validation helpers", () => {
  it("formats and parses integer cents cleanly without floating-point drift", () => {
    expect(formatCents(1099, "USD")).toBe("$10.99");
    expect(formatCents(4897, "USD")).toBe("$48.97");
    expect(formatCents(2990, "MYR")).toBe("RM 29.90");
    expect(formatCents(1250, "EUR")).toBe("€12.50");
    expect(formatCents(150000, "JPY")).toBe("¥1,500");
    expect(formatCents(999, "GBP")).toBe("£9.99");
    expect(formatCents(1890, "SGD")).toBe("S$18.90");
    expect(parsePriceInputToCents("$10.99")).toBe(1099);
    expect(parsePriceInputToCents("RM 29.9")).toBe(2990);
    expect(parsePriceInputToCents("120")).toBe(12000);
    expect(parsePriceInputToCents("abc")).toBeNull();
    expect(monthlyEquivalentCents(12000, "yearly")).toBe(1000);
    expect(monthlyEquivalentCents(1099, "monthly")).toBe(1099);
  });

  it("validates https-only cancel links and reminder labels", () => {
    expect(validateHttpsUrl("https://example.com/cancel")).toBeNull();
    expect(validateHttpsUrl("")).toBeNull();
    expect(validateHttpsUrl("http://example.com")).not.toBeNull();
    expect(validateHttpsUrl("javascript:alert(1)")).not.toBeNull();
    expect(reminderOffsetLabel(0)).toBe("Same day");
    expect(reminderOffsetLabel(1)).toBe("1 day before");
    expect(reminderOffsetLabel(2)).toBe("2 days before");
    expect(reminderOffsetLabel(7)).toBe("1 week before");
  });

  it("derives deterministic positive notification IDs", () => {
    const idA = planNotificationId("plan-abc");
    const idB = planNotificationId("plan-abc");
    expect(idA).toBe(idB);
    expect(idA).toBeGreaterThan(0);
    expect(idA).toBeLessThanOrEqual(0x7fffffff);
  });
});

describe("SubRadar screens & user flows", () => {
  it("renders Home cleanly without a Private badge", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "SubRadar" })).toBeInTheDocument();
    expect(screen.queryByText(/^Private$/i)).not.toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
  });

  it("creates a plan manually, views details, and marks it canceled", async () => {
    render(<App />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Add a plan" }));

    fireEvent.change(screen.getByLabelText("Service Name"), {
      target: { value: "Spotify" },
    });
    fireEvent.change(screen.getByLabelText(/Price/), {
      target: { value: "11.99" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Plan Details" })).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Spotify" })).toBeInTheDocument();
    expect(screen.getByText("RM 143.88")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark as Canceled" }));
    await waitFor(() => {
      expect(screen.getByText("Canceled")).toBeInTheDocument();
    });
  });

  it("auto-fills from pasted email text", async () => {
    render(<App />);
    const nav = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(nav).getByRole("button", { name: "Add a plan" }));
    fireEvent.click(screen.getByRole("tab", { name: "Paste Email" }));

    fireEvent.change(screen.getByLabelText("Receipt or trial email"), {
      target: { value: "Thanks for trying Netflix! Renews Dec 21 at $10.99/mo." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Auto-Fill from Email" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Service Name")).toHaveValue("Netflix");
    });
    expect(screen.getByLabelText(/Price/)).toHaveValue("10.99");
  });

  it("toggles dark theme and replays the 4-step welcome tour", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(screen.getByText("SubRadar · v1.0.0")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Theme" }));
    fireEvent.click(screen.getByRole("option", { name: "Espresso" }));
    expect(document.documentElement.dataset.theme).toBe("espresso");
    expect(document.documentElement.classList.contains("theme-transitioning")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Currency" }));
    const currencyOptions = screen.getAllByRole("option");
    expect(currencyOptions.length).toBeGreaterThanOrEqual(10);
    fireEvent.click(screen.getByRole("button", { name: "Close currency picker" }));

    fireEvent.click(screen.getByRole("button", { name: "Replay welcome tour" }));
    expect(
      screen.getByRole("heading", { name: "Every plan in one calm place" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("heading", { name: "Catch free trials before they charge" })
    ).toBeInTheDocument();

    // Slide back via Back button
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(
      screen.getByRole("heading", { name: "Every plan in one calm place" })
    ).toBeInTheDocument();

    // Jump via progress dot
    fireEvent.click(screen.getByRole("button", { name: "Go to slide 4" }));
    expect(
      screen.getByRole("heading", { name: "Private on your phone" })
    ).toBeInTheDocument();
  });

  it("shows exit confirmation modal on Android back at root", () => {
    render(<App />);
    fireEvent(window, new CustomEvent("subradar-back"));
    expect(screen.getByRole("dialog", { name: "Leave SubRadar?" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(screen.queryByRole("dialog", { name: "Leave SubRadar?" })).not.toBeInTheDocument();
  });

  it("closes open bottom sheet on Android back instead of navigating away", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("dialog", { name: "Choose a Theme" })).toBeInTheDocument();

    fireEvent(window, new CustomEvent("subradar-back"));
    expect(screen.queryByRole("dialog", { name: "Choose a Theme" })).not.toBeInTheDocument();
    // Still on Settings — did NOT jump back to Home
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
  });
});
