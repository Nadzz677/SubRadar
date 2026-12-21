import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AddPlan } from "./AddPlan";
import {
  addDaysToIsoDate,
  addMonthsToIsoDate,
  DEFAULT_SETTINGS,
  todayIsoLocal,
} from "../types/subscription";

describe("AddPlan screen", () => {
  it("validates empty name, invalid price, and non-https cancel link", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={onSave}
        onParseEmail={vi.fn()}
      />
    );

    // 1. Empty name
    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a service name.");
    expect(onSave).not.toHaveBeenCalled();

    // 2. Illogical price characters are sanitized live
    fireEvent.change(screen.getByLabelText("Service Name"), { target: { value: "Netflix" } });
    const priceInput = screen.getByLabelText(/Price/);
    fireEvent.change(priceInput, { target: { value: "6.....00" } });
    expect(priceInput).toHaveValue("6.00");

    fireEvent.change(priceInput, { target: { value: "invalid" } });
    expect(priceInput).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a valid price");
    expect(onSave).not.toHaveBeenCalled();

    // 3. Insecure http:// cancel link
    fireEvent.change(screen.getByLabelText(/Price/), { target: { value: "10.99" } });
    fireEvent.change(screen.getByLabelText("Cancel Link (optional)"), {
      target: { value: "http://netflix.com/cancel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));
    expect(screen.getByRole("alert")).toHaveTextContent("https://");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("supports custom reminder timing chips and saves integer cents", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={onSave}
        onParseEmail={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Service Name"), { target: { value: "Notion" } });
    fireEvent.change(screen.getByLabelText(/Price/), { target: { value: "12.50" } });
    fireEvent.click(screen.getByRole("button", { name: "Custom" }));
    fireEvent.change(screen.getByLabelText("Custom reminder days"), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText("Cancel Link (optional)"), {
      target: { value: "https://notion.so/billing" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Notion",
        priceCents: 1250,
        reminderOffsetDays: 14,
        cancelUrl: "https://notion.so/billing",
      })
    );
  });

  it("switches to Paste Email and populates parsed fields", async () => {
    const onParseEmail = vi.fn().mockResolvedValue({
      name: "Spotify",
      priceCents: 1590,
      currency: "MYR",
      billingCycle: "monthly",
      nextChargeDate: "2027-01-10",
      status: "trial",
      warnings: [],
    });

    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={vi.fn()}
        onParseEmail={onParseEmail}
      />
    );

    fireEvent.click(screen.getByRole("tab", { name: "Paste Email" }));
    fireEvent.change(screen.getByLabelText("Receipt or trial email"), {
      target: { value: "Thanks for trying Spotify! RM 15.90/mo." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Auto-Fill from Email" }));

    await waitFor(() => {
      expect(onParseEmail).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByLabelText("Service Name")).toHaveValue("Spotify");
    expect(screen.getByLabelText(/Price/)).toHaveValue("15.90");
    expect(screen.getByRole("button", { name: "Currency" })).toHaveTextContent("MYR (RM)");
  });

  it("opens popular logo picker, prefills service name, and offers device photo upload", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={onSave}
        onParseEmail={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Choose logo photo" }));
    expect(screen.getByRole("dialog", { name: "Choose a Logo" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Popular Icons" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "From Gallery" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "From Gallery" }));
    expect(screen.getByRole("button", { name: "Choose from Gallery" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Popular Icons" }));
    fireEvent.change(screen.getByPlaceholderText("Search services..."), {
      target: { value: "Google One" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Google One/i }));

    expect(screen.getByLabelText("Service Name")).toHaveValue("Google One");
    expect(screen.getByLabelText("Cancel Link (optional)")).toHaveValue(
      "https://one.google.com/settings"
    );
    fireEvent.change(screen.getByLabelText(/Price/), { target: { value: "1.99" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Plan" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Google One",
          logoData: "preset:google-one",
          cancelUrl: "https://one.google.com/settings",
          priceCents: 199,
        })
      );
    });
  });

  it("supports quick date shortcuts and preserves user-entered cancel link when picking a preset", () => {
    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={vi.fn()}
        onParseEmail={vi.fn()}
      />
    );

    const dateInput = screen.getByLabelText("Next Charge Date");
    fireEvent.click(screen.getByRole("button", { name: "+7 days" }));
    expect(dateInput).toHaveValue(addDaysToIsoDate(todayIsoLocal(), 7));

    fireEvent.click(screen.getByRole("button", { name: "+1 month" }));
    expect(dateInput).toHaveValue(addMonthsToIsoDate(todayIsoLocal(), 1));

    // User types custom link first; selecting preset must NOT overwrite it
    fireEvent.change(screen.getByLabelText("Cancel Link (optional)"), {
      target: { value: "https://custom.example/manage" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Choose logo photo" }));
    fireEvent.click(screen.getByRole("button", { name: /Spotify/i }));
    expect(screen.getByLabelText("Cancel Link (optional)")).toHaveValue(
      "https://custom.example/manage"
    );
  });

  it("filters LogoPickerModal by category chips and clears search inline", () => {
    render(
      <AddPlan
        settings={DEFAULT_SETTINGS}
        onSave={vi.fn()}
        onParseEmail={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Choose logo photo" }));
    fireEvent.click(screen.getByRole("button", { name: "AI" }));
    expect(screen.getByRole("button", { name: /ChatGPT/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Gemini/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Spotify/i })).not.toBeInTheDocument();

    const search = screen.getByPlaceholderText("Search services...");
    fireEvent.change(search, { target: { value: "Gem" } });
    expect(screen.getByRole("button", { name: /Gemini/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ChatGPT/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("button", { name: /ChatGPT/i })).toBeInTheDocument();
  });
});
