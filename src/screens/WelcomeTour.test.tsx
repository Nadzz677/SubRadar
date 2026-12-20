import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WelcomeTour } from "./WelcomeTour";

describe("WelcomeTour screen", () => {
  it("walks forward, backward, skips, and supports progress dots", () => {
    const onComplete = vi.fn();
    render(<WelcomeTour onComplete={onComplete} />);

    expect(screen.getByRole("heading", { name: "Every plan in one calm place" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("heading", { name: "Catch free trials before they charge" })).toBeInTheDocument();

    // Slide back via Back button
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Every plan in one calm place" })).toBeInTheDocument();

    // Skip disables reminders and persists onboarding completion
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(onComplete).toHaveBeenCalledWith(false);
  });

  it("persists reminder choice from final slide buttons", () => {
    const onComplete = vi.fn();
    render(<WelcomeTour onComplete={onComplete} />);

    fireEvent.click(screen.getByRole("button", { name: "Go to slide 4" }));
    expect(screen.getByRole("heading", { name: "Private on your phone" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Turn On Reminders & Start" }));
    expect(onComplete).toHaveBeenCalledWith(true);

    onComplete.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Set up reminders later" }));
    expect(onComplete).toHaveBeenCalledWith(false);
  });

  it("supports touch swipe left/right and Android back events", () => {
    const onRequestExit = vi.fn();
    render(<WelcomeTour onComplete={vi.fn()} onRequestExit={onRequestExit} />);

    const section = screen.getByRole("heading", { name: "Every plan in one calm place" }).closest("section")!;
    fireEvent.touchStart(section, { touches: [{ clientX: 280 }] });
    fireEvent.touchEnd(section, { changedTouches: [{ clientX: 120 }] });
    expect(screen.getByRole("heading", { name: "Catch free trials before they charge" })).toBeInTheDocument();

    // Android back goes to previous slide first, then requests exit at slide 0
    fireEvent(window, new CustomEvent("subradar-back"));
    expect(screen.getByRole("heading", { name: "Every plan in one calm place" })).toBeInTheDocument();
    expect(onRequestExit).not.toHaveBeenCalled();

    fireEvent(window, new CustomEvent("subradar-back"));
    expect(onRequestExit).toHaveBeenCalledTimes(1);
  });
});
