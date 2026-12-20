import { Bell, CreditCard, Home, Plus, SlidersHorizontal } from "lucide-react";
import type { AppRoute } from "../types/subscription";

interface BottomNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  pendingAlertCount?: number;
}

export function BottomNav({
  activeRoute,
  onNavigate,
  pendingAlertCount = 0,
}: BottomNavProps) {
  const isSelected = (route: AppRoute) =>
    activeRoute === route || (route === "plans" && activeRoute === "details");

  const itemClass = (route: AppRoute) =>
    `relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
      isSelected(route)
        ? "text-[var(--color-accent)]"
        : "text-[var(--color-text-secondary)]"
    }`;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-3.5"
      style={{ paddingBottom: "calc(2px + var(--safe-bottom))" }}
    >
      <nav
        aria-label="Main navigation"
        className="pointer-events-auto relative flex w-full max-w-md items-center justify-between rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 shadow-[var(--shadow-nav)]"
        style={{ height: "var(--nav-height)" }}
      >
        <button
          type="button"
          className={itemClass("home")}
          aria-current={isSelected("home") ? "page" : undefined}
          onClick={() => onNavigate("home")}
        >
          <Home size={20} strokeWidth={isSelected("home") ? 2.2 : 1.85} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={itemClass("plans")}
          aria-current={isSelected("plans") ? "page" : undefined}
          onClick={() => onNavigate("plans")}
        >
          <CreditCard size={20} strokeWidth={isSelected("plans") ? 2.2 : 1.85} />
          <span>Plans</span>
        </button>

        <div className="flex w-[70px] shrink-0 items-center justify-center">
          <button
            type="button"
            aria-label="Add a plan"
            onClick={() => onNavigate("add")}
            className="flex h-[60px] w-[60px] -translate-y-3 flex-col items-center justify-center rounded-full border-4 border-[var(--color-bg)] bg-[var(--color-accent)] text-[var(--color-accent-contrast)] shadow-[var(--shadow-fab)] transition-transform active:scale-95"
          >
            <Plus size={21} strokeWidth={2.3} />
            <span className="text-[10px] font-semibold leading-none">Add</span>
          </button>
        </div>

        <button
          type="button"
          className={itemClass("alerts")}
          aria-current={isSelected("alerts") ? "page" : undefined}
          onClick={() => onNavigate("alerts")}
        >
          <span className="relative">
            <Bell size={20} strokeWidth={isSelected("alerts") ? 2.2 : 1.85} />
            {pendingAlertCount > 0 && (
              <span
                className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[var(--color-trial)]"
                aria-hidden="true"
              />
            )}
          </span>
          <span>Alerts</span>
        </button>

        <button
          type="button"
          className={itemClass("settings")}
          aria-current={isSelected("settings") ? "page" : undefined}
          onClick={() => onNavigate("settings")}
        >
          <SlidersHorizontal size={20} strokeWidth={isSelected("settings") ? 2.2 : 1.85} />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}
