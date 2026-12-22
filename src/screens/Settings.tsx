import { type ChangeEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronRight,
  CloudDownload,
  Download,
  ExternalLink,
  LogOut,
  Minus,
  RefreshCw,
  Upload,
} from "lucide-react";
import { GitHubIcon, GoogleIcon } from "../components/BrandIcons";
import { CurrencyDropdown } from "../components/CurrencyDropdown";
import { ThemeDropdown } from "../components/ThemeDropdown";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { useModalBackHandler } from "../lib/backStack";
import {
  EMPTY_GOOGLE_STATUS,
  formatLastSynced,
  type GoogleAuthStatus,
} from "../lib/googleDrive";
import { openSafeHttpsUrl } from "../lib/links";
import {
  hasNativeBackupPicker,
  pickNativeBackupFile,
  saveBackupFile,
  triggerHaptic,
} from "../lib/native";
import type { AppSettings, BackupPayload } from "../types/subscription";

const GITHUB_URL = "https://github.com/Nadzz677";

type SupportPanel = "whatwe" | "privacy" | "terms" | "developer" | null;

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onReplayTour: () => void;
  onExportBackup: () => Promise<BackupPayload>;
  onImportBackup: (payload: BackupPayload) => Promise<void>;
  onImportBackupJson?: (rawJson: string) => Promise<void>;
  notificationPermissionGranted?: boolean;
  onRequestNotificationPermission?: () => Promise<boolean>;
  googleStatus?: GoogleAuthStatus;
  onGoogleSignIn?: () => Promise<void>;
  onGoogleSyncNow?: () => Promise<void>;
  onGoogleRestore?: () => Promise<void>;
  onGoogleSignOut?: () => Promise<void>;
}

export function Settings({
  settings,
  onUpdateSettings,
  onReplayTour,
  onExportBackup,
  onImportBackup,
  onImportBackupJson,
  notificationPermissionGranted = true,
  onRequestNotificationPermission,
  googleStatus = EMPTY_GOOGLE_STATUS,
  onGoogleSignIn,
  onGoogleSyncNow,
  onGoogleRestore,
  onGoogleSignOut,
}: SettingsProps) {
  const [openPanel, setOpenPanel] = useState<SupportPanel>("developer");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState<"signin" | "sync" | "restore" | "signout" | null>(
    null
  );
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useModalBackHandler(confirmSignOut, () => setConfirmSignOut(false));

  const runGoogleAction = async (
    kind: "signin" | "sync" | "restore" | "signout",
    action: (() => Promise<void>) | undefined,
    successText: string
  ) => {
    if (!action) return;
    triggerHaptic();
    setErrorMessage(null);
    setStatusMessage(null);
    setGoogleBusy(kind);
    try {
      await action();
      setStatusMessage(successText);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not complete Google Drive action.");
    } finally {
      setGoogleBusy(null);
    }
  };

  const patch = async (partial: Partial<AppSettings>) => {
    setErrorMessage(null);
    try {
      await onUpdateSettings({ ...settings, ...partial });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not save setting.");
    }
  };

  const handleBackup = async () => {
    triggerHaptic();
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const payload = await onExportBackup();
      const json = JSON.stringify(payload, null, 2);
      const fileName = `subradar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const outcome = await saveBackupFile(fileName, json);
      if (outcome === "saved") {
        setStatusMessage("Backup file saved.");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not create backup.");
    }
  };

  const handleRestoreRawJson = async (raw: string) => {
    if (onImportBackupJson) {
      await onImportBackupJson(raw);
      return;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("schemaVersion" in parsed) ||
      !("plans" in parsed) ||
      !Array.isArray((parsed as BackupPayload).plans)
    ) {
      throw new Error("That file does not look like a SubRadar backup.");
    }
    await onImportBackup(parsed as BackupPayload);
  };

  const handleRestoreClick = async () => {
    triggerHaptic();
    setErrorMessage(null);
    setStatusMessage(null);
    if (hasNativeBackupPicker()) {
      try {
        const picked = await pickNativeBackupFile();
        if (picked.canceled || !picked.content) return;
        await handleRestoreRawJson(picked.content);
        setStatusMessage("Backup restored.");
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Could not read that backup file."
        );
      }
      return;
    }
    fileInputRef.current?.click();
  };

  const handleRestoreFile = async (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Backup file is too large.");
      return;
    }

    try {
      const raw = await file.text();
      await handleRestoreRawJson(raw);
      setStatusMessage("Backup restored.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not read that backup file."
      );
    }
  };

  const handleOpenGitHub = async () => {
    setErrorMessage(null);
    try {
      await openSafeHttpsUrl(GITHUB_URL);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not open GitHub.");
    }
  };

  const togglePanel = (panel: Exclude<SupportPanel, null>) => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  return (
    <section className="mx-auto max-w-md space-y-5 px-4 pt-5">
      <h1 className="text-[28px] font-bold tracking-tight">Settings</h1>

      {/* REMINDERS */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Reminders
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4">
            <span className="text-sm font-medium">Trial &amp; renewal alerts</span>
            <ToggleSwitch
              checked={settings.remindersEnabled}
              onChange={(next) => void patch({ remindersEnabled: next })}
              label="Trial and renewal alerts"
            />
          </div>

          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4">
            <span className="text-sm font-medium">Watch for ending trials</span>
            <ToggleSwitch
              checked={settings.watchEndingTrials}
              onChange={(next) => void patch({ watchEndingTrials: next })}
              label="Watch for ending trials"
            />
          </div>

          {settings.remindersEnabled && !notificationPermissionGranted && onRequestNotificationPermission && (
            <div className="flex items-center justify-between gap-3 bg-[var(--color-trial-soft)]/50 px-4 py-3">
              <p className="text-xs leading-snug text-[var(--color-trial-text)]">
                Phone notifications are blocked for SubRadar.
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  void onRequestNotificationPermission();
                }}
                className="min-h-[34px] shrink-0 rounded-full bg-[var(--color-trial)] px-3 text-xs font-semibold text-white active:scale-95"
              >
                Turn on
              </button>
            </div>
          )}
        </div>
      </div>

      {/* DISPLAY */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Display
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4">
            <label htmlFor="settings-currency" className="text-sm font-medium">
              Currency
            </label>
            <CurrencyDropdown
              id="settings-currency"
              value={settings.currency}
              onChange={(next) => void patch({ currency: next })}
            />
          </div>

          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4">
            <label htmlFor="settings-theme" className="text-sm font-medium">
              Theme
            </label>
            <ThemeDropdown
              value={settings.theme}
              onChange={(next) => void patch({ theme: next })}
            />
          </div>
        </div>
      </div>

      {/* GOOGLE DRIVE SYNC */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Google Drive Sync
        </h2>
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                <GoogleIcon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {googleStatus.signedIn && googleStatus.email
                    ? googleStatus.email
                    : "Google Account"}
                </p>
                <p className="truncate text-xs text-[var(--color-text-secondary)]">
                  {googleStatus.signedIn
                    ? `${formatLastSynced(googleStatus.lastSyncedAt)} · Auto-sync on`
                    : "Optional · Auto-saves to your Google Drive"}
                </p>
              </div>
              {!googleStatus.signedIn && (
                <button
                  type="button"
                  disabled={googleBusy !== null}
                  onClick={() =>
                    void runGoogleAction("signin", onGoogleSignIn, "Signed in to Google Drive.")
                  }
                  className="min-h-[40px] shrink-0 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-text)] transition-transform active:scale-95 disabled:opacity-60"
                >
                  {googleBusy === "signin" ? "Signing in..." : "Sign in"}
                </button>
              )}
            </div>

            {googleStatus.signedIn && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  disabled={googleBusy !== null}
                  onClick={() =>
                    void runGoogleAction("sync", onGoogleSyncNow, "Synced backup to Google Drive.")
                  }
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent)] px-3 text-xs font-semibold text-[var(--color-accent-contrast)] transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  <RefreshCw
                    size={14}
                    className={googleBusy === "sync" ? "animate-spin" : ""}
                  />
                  {googleBusy === "sync" ? "Syncing..." : "Sync Now"}
                </button>
                <button
                  type="button"
                  disabled={googleBusy !== null}
                  onClick={() =>
                    void runGoogleAction(
                      "restore",
                      onGoogleRestore,
                      "Backup restored from Google Drive."
                    )
                  }
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  <CloudDownload size={14} />
                  {googleBusy === "restore" ? "Restoring..." : "Restore"}
                </button>
                <button
                  type="button"
                  disabled={googleBusy !== null}
                  onClick={() => {
                    triggerHaptic();
                    setConfirmSignOut(true);
                  }}
                  aria-label="Sign out of Google"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] px-3 text-xs font-semibold text-[var(--color-danger)] transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LOCAL BACKUP */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Local Backup
        </h2>
        <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs text-[var(--color-text-secondary)]">
            Save or restore a backup file directly on this device.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleBackup}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] text-sm font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98]"
            >
              <Download size={16} />
              Save Backup
            </button>
            <button
              type="button"
              onClick={() => void handleRestoreClick()}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] text-sm font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98]"
            >
              <Upload size={16} />
              Restore File
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <p className="rounded-[var(--radius-control)] bg-[var(--color-success-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-success)]">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger)]"
        >
          {errorMessage}
        </p>
      )}

      {/* ABOUT & SUPPORT */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          About &amp; Support
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          <button
            type="button"
            onClick={onReplayTour}
            className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-sm font-medium"
          >
            <span>Replay welcome tour</span>
            <ChevronRight size={17} className="text-[var(--color-text-secondary)]" />
          </button>

          <div>
            <button
              type="button"
              onClick={() => togglePanel("whatwe")}
              aria-expanded={openPanel === "whatwe"}
              className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-sm font-medium"
            >
              <span>What SubRadar Does</span>
              {openPanel === "whatwe" ? (
                <ChevronDown size={17} className="text-[var(--color-accent)]" />
              ) : (
                <ChevronRight size={17} className="text-[var(--color-text-secondary)]" />
              )}
            </button>
            {openPanel === "whatwe" && (
              <div className="space-y-4 px-4 pb-4 text-xs leading-relaxed">
                <div className="space-y-2">
                  <p className="font-semibold text-[var(--color-success)]">
                    What we provide
                  </p>
                  <ul className="space-y-1.5 text-[var(--color-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                      <span>A private space on your phone to track trials, active plans, and canceled services.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                      <span>Flexible on-device reminders before a free trial or renewal charges.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                      <span>Quick entry by typing details or pasting a receipt email to prefill the form.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                      <span>Monthly and yearly spending totals with bar and pie breakdowns across 13 currencies.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check size={14} className="mt-0.5 shrink-0 text-[var(--color-success)]" />
                      <span>Local backup files and optional Google Drive backup saved only to your own account.</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                  <p className="font-semibold text-[var(--color-text)]">
                    What we don&apos;t provide
                  </p>
                  <ul className="space-y-1.5 text-[var(--color-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <Minus size={14} className="mt-0.5 shrink-0 text-[var(--color-text-secondary)]" />
                      <span>No bank, card, or email inbox connections, and no automatic transaction scanning.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Minus size={14} className="mt-0.5 shrink-0 text-[var(--color-text-secondary)]" />
                      <span>SubRadar cannot cancel a subscription for you—you confirm cancellation directly with each provider.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Minus size={14} className="mt-0.5 shrink-0 text-[var(--color-text-secondary)]" />
                      <span>No automatic exchange-rate conversion between different currencies.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Minus size={14} className="mt-0.5 shrink-0 text-[var(--color-text-secondary)]" />
                      <span>No refunds, billing dispute handling, or financial advice.</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => togglePanel("privacy")}
              aria-expanded={openPanel === "privacy"}
              className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-sm font-medium"
            >
              <span>Privacy &amp; Usage</span>
              {openPanel === "privacy" ? (
                <ChevronDown size={17} className="text-[var(--color-accent)]" />
              ) : (
                <ChevronRight size={17} className="text-[var(--color-text-secondary)]" />
              )}
            </button>
            {openPanel === "privacy" && (
              <div className="space-y-3 px-4 pb-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                <div>
                  <p className="font-semibold text-[var(--color-text)]">On-device by design</p>
                  <p className="mt-0.5">
                    Your plans, notes, reminder schedules, alert history, and custom logo photos
                    are stored solely on your device inside SubRadar&apos;s private app storage.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">No accounts, ads, or tracking</p>
                  <p className="mt-0.5">
                    SubRadar requires no login, asks for no bank or card details, displays no
                    advertising, and collects no personal analytics or usage telemetry.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Pasted receipt text</p>
                  <p className="mt-0.5">
                    When you paste a receipt email to auto-fill a plan, SubRadar reads it locally
                    on your phone. The raw email text is never sent to any server and is cleared
                    as soon as you leave the form.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Links, permissions &amp; backups</p>
                  <p className="mt-0.5">
                    Cancel links open only secure https:// pages in your default browser.
                    Notification permission is used solely for your chosen reminders. Backup files
                    are saved only when you tap Backup and contain a plain copy of your saved data
                    for your own safekeeping.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => togglePanel("terms")}
              aria-expanded={openPanel === "terms"}
              className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-sm font-medium"
            >
              <span>Terms &amp; Conditions</span>
              {openPanel === "terms" ? (
                <ChevronDown size={17} className="text-[var(--color-accent)]" />
              ) : (
                <ChevronRight size={17} className="text-[var(--color-text-secondary)]" />
              )}
            </button>
            {openPanel === "terms" && (
              <div className="space-y-3 px-4 pb-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Personal tracking tool</p>
                  <p className="mt-0.5">
                    SubRadar is provided as a personal organization and reminder aid to help you
                    review recurring expenses and free trials. It is not a bank, payment processor,
                    or financial advisor.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Your responsibility to verify</p>
                  <p className="mt-0.5">
                    Because prices, taxes, renewal cycles, and trial deadlines can change at any
                    time, you remain responsible for verifying billing details and cancellation
                    confirmations directly with each service provider.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Reminder delivery</p>
                  <p className="mt-0.5">
                    Local alerts depend on your phone&apos;s notification permissions, battery
                    optimization rules, and system clock. Timely delivery cannot be guaranteed
                    if your device restricts background alerts or is powered off.
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[var(--color-text)]">Third-party services &amp; backups</p>
                  <p className="mt-0.5">
                    Service names, logos, and external cancellation websites belong to their
                    respective owners, and SubRadar is not affiliated with them. The app is
                    offered &ldquo;as is&rdquo; without warranty; consider keeping periodic local
                    backups before changing phones or uninstalling.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => togglePanel("developer")}
              aria-expanded={openPanel === "developer"}
              className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-sm font-semibold"
            >
              <span>Developer &amp; Report an Issue</span>
              {openPanel === "developer" ? (
                <ChevronDown size={17} className="text-[var(--color-accent)]" />
              ) : (
                <ChevronRight size={17} className="text-[var(--color-text-secondary)]" />
              )}
            </button>
            {openPanel === "developer" && (
              <div className="space-y-3 px-4 pb-4">
                <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  Found a bug or have an idea? Reach out or report an issue on GitHub.
                </p>
                <button
                  type="button"
                  onClick={handleOpenGitHub}
                  className="flex min-h-[46px] w-full items-center justify-between rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] px-3.5 text-sm font-semibold text-[var(--color-accent)]"
                >
                  <span className="flex items-center gap-2">
                    <GitHubIcon size={18} />
                    github.com/Nadzz677
                  </span>
                  <ExternalLink size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <p className="pb-2 text-center text-xs text-[var(--color-text-secondary)]">
        SubRadar · v1.0.0
      </p>

      {confirmSignOut &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="signout-dialog-title"
            className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-5 backdrop-blur-[2px]"
            onClick={() => setConfirmSignOut(false)}
          >
            <div
              className="modal-card-enter w-full max-w-[340px] rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-left shadow-[var(--shadow-nav)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5">
                <LogOut
                  size={22}
                  strokeWidth={2.25}
                  className="shrink-0 text-[var(--color-danger)]"
                  aria-hidden="true"
                />
                <h2
                  id="signout-dialog-title"
                  className="text-[19px] font-bold tracking-tight text-[var(--color-danger)]"
                >
                  Sign Out
                </h2>
              </div>

              <div className="my-4 border-t border-[var(--color-border)]" aria-hidden="true" />

              <p className="text-[15px] leading-snug text-[var(--color-text)]">
                Are you sure you want to sign out? Your saved plans will stay on this phone, and
                Google Drive auto-sync will pause.
              </p>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    setConfirmSignOut(false);
                  }}
                  className="min-h-[50px] shrink-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-6 text-[15px] font-semibold text-[var(--color-text)] transition-transform active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={googleBusy !== null}
                  onClick={() => {
                    setConfirmSignOut(false);
                    void runGoogleAction(
                      "signout",
                      onGoogleSignOut,
                      "Signed out of Google Drive."
                    );
                  }}
                  className="min-h-[50px] flex-1 rounded-2xl bg-[var(--color-danger)] text-[15px] font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-60"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
