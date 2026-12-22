import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Settings } from "./Settings";
import { DEFAULT_SETTINGS } from "../types/subscription";

describe("Settings screen", () => {
  it("selects themes via swatch dropdown, changes currency, and toggles reminder switches", async () => {
    const onUpdateSettings = vi.fn().mockResolvedValue(undefined);
    render(
      <Settings
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={onUpdateSettings}
        onReplayTour={vi.fn()}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Theme" }));
    expect(screen.getByRole("dialog", { name: "Choose a Theme" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Match phone" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Sage" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Forest" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "Forest" }));
    await waitFor(() => {
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ theme: "forest" })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Currency" }));
    expect(screen.getByRole("dialog", { name: "Choose Currency" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: /Malaysian Ringgit/i }));
    await waitFor(() => {
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ currency: "MYR" })
      );
    });

    fireEvent.click(screen.getByRole("switch", { name: "Trial and renewal alerts" }));
    await waitFor(() => {
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ remindersEnabled: false })
      );
    });

    fireEvent.click(screen.getByRole("switch", { name: "Watch for ending trials" }));
    await waitFor(() => {
      expect(onUpdateSettings).toHaveBeenCalledWith(
        expect.objectContaining({ watchEndingTrials: false })
      );
    });
  });

  it("expands and collapses About & Support accordions and replays welcome tour", () => {
    const onReplayTour = vi.fn();
    render(
      <Settings
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
        onReplayTour={onReplayTour}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
      />
    );

    // Developer panel starts expanded with GitHub link
    expect(screen.getByText("github.com/Nadzz677")).toBeInTheDocument();

    // Open What SubRadar Does
    fireEvent.click(screen.getByRole("button", { name: /What SubRadar Does/i }));
    expect(screen.getByText("What we provide")).toBeInTheDocument();
    expect(screen.getByText("What we don't provide")).toBeInTheDocument();

    // Open Privacy & Usage
    fireEvent.click(screen.getByRole("button", { name: /Privacy & Usage/i }));
    expect(screen.getByText("On-device by design")).toBeInTheDocument();
    expect(screen.queryByText("github.com/Nadzz677")).not.toBeInTheDocument();

    // Open Terms & Conditions
    fireEvent.click(screen.getByRole("button", { name: /Terms & Conditions/i }));
    expect(screen.getByText("Personal tracking tool")).toBeInTheDocument();

    // Collapse Terms & Conditions
    fireEvent.click(screen.getByRole("button", { name: /Terms & Conditions/i }));
    expect(screen.queryByText("Personal tracking tool")).not.toBeInTheDocument();

    // Replay welcome tour
    fireEvent.click(screen.getByRole("button", { name: "Replay welcome tour" }));
    expect(onReplayTour).toHaveBeenCalledTimes(1);
    expect(screen.getByText("SubRadar · v1.0.1")).toBeInTheDocument();
  });

  it("renders signed-out and signed-in Google Drive backup states cleanly", async () => {
    const onGoogleSignIn = vi.fn().mockRejectedValue(
      new Error("Google Drive backup is not set up in this build yet.")
    );
    const onGoogleSyncNow = vi.fn().mockResolvedValue(undefined);
    const onGoogleRestore = vi.fn().mockResolvedValue(undefined);
    const onGoogleSignOut = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <Settings
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
        onReplayTour={vi.fn()}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
        googleStatus={{ signedIn: false, email: null, lastSyncedAt: null }}
        onGoogleSignIn={onGoogleSignIn}
        onGoogleSyncNow={onGoogleSyncNow}
        onGoogleRestore={onGoogleRestore}
        onGoogleSignOut={onGoogleSignOut}
      />
    );

    expect(screen.getByText("Google Drive Sync")).toBeInTheDocument();
    expect(screen.getByText("Local Backup")).toBeInTheDocument();
    expect(screen.getByText("Optional · Auto-saves to your Google Drive")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Google Drive backup is not set up in this build yet."
      );
    });

    rerender(
      <Settings
        settings={DEFAULT_SETTINGS}
        onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
        onReplayTour={vi.fn()}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
        googleStatus={{
          signedIn: true,
          email: "alex@example.com",
          lastSyncedAt: "2026-12-21T06:00:00Z",
        }}
        onGoogleSignIn={onGoogleSignIn}
        onGoogleSyncNow={onGoogleSyncNow}
        onGoogleRestore={onGoogleRestore}
        onGoogleSignOut={onGoogleSignOut}
      />
    );

    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
    expect(screen.getByText(/Last synced.*Auto-sync on/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Sync Now/i }));
    await waitFor(() => expect(onGoogleSyncNow).toHaveBeenCalledTimes(1));

    // Clicking Sign out opens confirmation modal first
    fireEvent.click(screen.getByRole("button", { name: "Sign out of Google" }));
    expect(screen.getByRole("dialog", { name: "Sign Out" })).toBeInTheDocument();
    expect(onGoogleSignOut).not.toHaveBeenCalled();

    // Cancel keeps user signed in
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog", { name: "Sign Out" })).not.toBeInTheDocument();
    expect(onGoogleSignOut).not.toHaveBeenCalled();

    // Confirming Sign Out invokes handler
    fireEvent.click(screen.getByRole("button", { name: "Sign out of Google" }));
    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(onGoogleSignOut).toHaveBeenCalledTimes(1));
  });

  it("shows notification permission warning banner when reminders are blocked", async () => {
    const onRequestNotificationPermission = vi.fn().mockResolvedValue(true);
    render(
      <Settings
        settings={{ ...DEFAULT_SETTINGS, remindersEnabled: true }}
        onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
        onReplayTour={vi.fn()}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
        notificationPermissionGranted={false}
        onRequestNotificationPermission={onRequestNotificationPermission}
      />
    );

    expect(screen.getByText("Phone notifications are blocked for SubRadar.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Turn on" }));
    await waitFor(() => expect(onRequestNotificationPermission).toHaveBeenCalledTimes(1));
  });
});
