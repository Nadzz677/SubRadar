import { type ChangeEvent, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Upload,
} from "lucide-react";
import { GitHubIcon, GoogleIcon } from "../components/BrandIcons";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { openSafeHttpsUrl } from "../lib/links";
import {
  CURRENCIES,
  type AppSettings,
  type BackupPayload,
  type Currency,
  type ThemeMode,
} from "../types/subscription";

const OFFSET_PRESETS = [
  { label: "1 day", days: 1 },
  { label: "2 days", days: 2 },
  { label: "1 week", days: 7 },
] as const;

const GITHUB_URL = "https://github.com/Nadzz677";

type SupportPanel = "privacy" | "terms" | "developer" | null;

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onReplayTour: () => void;
  onExportBackup: () => Promise<BackupPayload>;
  onImportBackup: (payload: BackupPayload) => Promise<void>;
}

export function Settings({
  settings,
  onUpdateSettings,
  onReplayTour,
  onExportBackup,
  onImportBackup,
}: SettingsProps) {
  const isPreset = OFFSET_PRESETS.some(
    (p) => p.days === settings.defaultReminderOffsetDays
  );
  const [customMode, setCustomMode] = useState(!isPreset);
  const [openPanel, setOpenPanel] = useState<SupportPanel>("developer");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const patch = async (partial: Partial<AppSettings>) => {
    setErrorMessage(null);
    try {
      await onUpdateSettings({ ...settings, ...partial });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not save setting.");
    }
  };

  const handleBackup = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const payload = await onExportBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `subradar-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatusMessage("Backup file saved.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not create backup.");
    }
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
      const parsed: unknown = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("schemaVersion" in parsed) ||
        !("plans" in parsed) ||
        !Array.isArray((parsed as BackupPayload).plans)
      ) {
        setErrorMessage("That file does not look like a SubRadar backup.");
        return;
      }
      await onImportBackup(parsed as BackupPayload);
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
          <div className="space-y-3 p-4">
            <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1">
              {OFFSET_PRESETS.map((preset) => {
                const selected =
                  !customMode && settings.defaultReminderOffsetDays === preset.days;
                return (
                  <button
                    key={preset.days}
                    type="button"
                    onClick={() => {
                      setCustomMode(false);
                      void patch({ defaultReminderOffsetDays: preset.days });
                    }}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                        : "text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCustomMode(true)}
                className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                  customMode
                    ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                Custom
              </button>
            </div>

            {customMode && (
              <div className="flex min-h-[44px] items-center justify-between rounded-[var(--radius-control)] bg-[var(--color-bg)] px-3 text-sm">
                <span className="text-[var(--color-text-secondary)]">Default timing</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={365}
                    aria-label="Custom default reminder days"
                    value={settings.defaultReminderOffsetDays}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (Number.isFinite(val)) {
                        void patch({
                          defaultReminderOffsetDays: Math.max(0, Math.min(365, val)),
                        });
                      }
                    }}
                    className="w-16 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-right text-sm font-semibold focus:outline-none"
                  />
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    days before
                  </span>
                </div>
              </div>
            )}
          </div>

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
            <select
              id="settings-currency"
              value={settings.currency}
              onChange={(e) => void patch({ currency: e.target.value as Currency })}
              className="min-h-[40px] rounded-xl bg-[var(--color-surface-muted)] px-3 text-sm font-semibold text-[var(--color-text)] focus:outline-none"
            >
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-h-[58px] items-center justify-between gap-3 px-4">
            <span className="text-sm font-medium">Theme</span>
            <div className="grid grid-cols-2 rounded-xl bg-[var(--color-surface-muted)] p-1">
              {(["light", "dark"] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => void patch({ theme: mode })}
                  aria-pressed={settings.theme === mode}
                  className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold capitalize transition-colors ${
                    settings.theme === mode
                      ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                      : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BACKUP */}
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Backup
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          <div className="space-y-1.5 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                <GoogleIcon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Google Account</p>
                <p className="truncate text-xs text-[var(--color-text-secondary)]">
                  Sync your plans across phones
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setStatusMessage(
                    "Google Drive backup is optional and coming in a future update."
                  )
                }
                className="min-h-[40px] shrink-0 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-text)]"
              >
                Sign in
              </button>
            </div>
            <p className="pt-1 text-xs text-[var(--color-text-secondary)]">
              Optional · Saved to your own Google Drive
            </p>
          </div>

          <div className="space-y-3 p-4">
            <p className="text-xs text-[var(--color-text-secondary)]">
              Or keep a local file on this device.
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
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] text-sm font-semibold text-[var(--color-text)]"
              >
                <Download size={16} />
                Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] text-sm font-semibold text-[var(--color-text)]"
              >
                <Upload size={16} />
                Restore
              </button>
            </div>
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
              <p className="px-4 pb-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                Your plans, reminders, and notes stay on this phone. SubRadar does not
                require an account, does not connect to your bank, and never sends your
                pasted emails anywhere.
              </p>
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
              <p className="px-4 pb-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                SubRadar helps you track upcoming charges and free trials. Always double-check
                renewal dates and cancellation confirmation emails directly with each service.
              </p>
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
    </section>
  );
}
