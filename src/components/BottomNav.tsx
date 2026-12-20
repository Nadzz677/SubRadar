import { Bell, CreditCard, Home, Plus, SlidersHorizontal } from "lucide-react";
import type { AppRoute } from "../types/subscription";

interface BottomNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function BottomNav({ activeRoute, onNavigate }: BottomNavProps) {
  const isSelected = (route: AppRoute) =>
    activeRoute === route || (route === "plans" && activeRoute === "details");

  const itemClass = (route: AppRoute) =>
    `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-xs font-medium transition-colors ${
      isSelected(route)
        ? "text-[var(--color-accent)]"
        : "text-[var(--color-text-secondary)]"
    }`;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4"
      style={{ paddingBottom: "calc(12px + var(--safe-bottom))" }}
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
          <Home size={20} strokeWidth={1.9} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={itemClass("plans")}
          aria-current={isSelected("plans") ? "page" : undefined}
          onClick={() => onNavigate("plans")}
        >
          <CreditCard size={20} strokeWidth={1.9} />
          <span>Plans</span>
        </button>

        <div className="flex w-16 items-center justify-center">
          <button
            type="button"
            aria-label="Add a plan"
            onClick={() => onNavigate("add")}
            className="flex h-16 w-16 -translate-y-4 flex-col items-center justify-center rounded-full border-4 border-[var(--color-surface)] bg-[var(--color-accent)] text-[var(--color-accent-contrast)] shadow-[var(--shadow-fab)] transition-transform active:scale-95"
          >
            <Plus size={22} strokeWidth={2.2} />
            <span className="text-[10px] font-semibold leading-none">Add</span>
          </button>
        </div>

        <button
          type="button"
          className={itemClass("alerts")}
          aria-current={isSelected("alerts") ? "page" : undefined}
          onClick={() => onNavigate("alerts")}
        >
          <Bell size={20} strokeWidth={1.9} />
          <span>Alerts</span>
        </button>

        <button
          type="button"
          className={itemClass("settings")}
          aria-current={isSelected("settings") ? "page" : undefined}
          onClick={() => onNavigate("settings")}
        >
          <SlidersHorizontal size={20} strokeWidth={1.9} />
          <span>Settings</span>
        </button>
      </nav>
    </div>
  );
}
