import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App";
import { formatCents } from "./types/subscription";

describe("SubRadar shell", () => {
  it("renders Home screen and floating bottom navigation", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "SubRadar" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add a plan" })).toBeInTheDocument();
  });

  it("switches to Add Plan with Manual and Paste Email tabs", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Add a plan" }));
    expect(screen.getByRole("heading", { name: "Add a Plan" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Manual" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Paste Email" })).toBeInTheDocument();
  });

  it("formats integer cents cleanly for USD and MYR", () => {
    expect(formatCents(1099, "USD")).toBe("$10.99");
    expect(formatCents(4897, "USD")).toBe("$48.97");
    expect(formatCents(2990, "MYR")).toBe("RM 29.90");
    expect(formatCents(0, "USD")).toBe("$0.00");
  });
});
