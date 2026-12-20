import type { ThemeMode } from "../types/subscription";

interface SettingsProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onReplayTour: () => void;
}

export function Settings({ theme, onToggleTheme, onReplayTour }: SettingsProps) {
  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

      <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between p-4">
          <span className="text-sm font-medium">Theme</span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg bg-[var(--color-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)]"
          >
            {theme === "light" ? "Light" : "Dark"}
          </button>
        </div>

        <button
          type="button"
          onClick={onReplayTour}
          className="flex w-full items-center justify-between p-4 text-left text-sm font-medium"
        >
          <span>Replay welcome tour</span>
          <span className="text-[var(--color-text-secondary)]">›</span>
        </button>
      </div>
    </section>
  );
}
