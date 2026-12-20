import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import {
  formatCents,
  formatShortDate,
  formatTimeLeft,
  type Plan,
} from "../types/subscription";

type FilterOption = "all" | "trial" | "active" | "canceled";

const FILTERS: { key: FilterOption; label: string }[] = [
  { key: "all", label: "All" },
  { key: "trial", label: "Trials" },
  { key: "active", label: "Active" },
  { key: "canceled", label: "Canceled" },
];

interface MyPlansProps {
  plans: Plan[];
  onSelectPlan: (planId: string) => void;
}

export function MyPlans({ plans, onSelectPlan }: MyPlansProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterOption>("all");

  const filteredPlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plans.filter((plan) => {
      if (filter !== "all" && plan.status !== filter) return false;
      if (q && !plan.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [plans, query, filter]);

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-5">
      <h1 className="text-[28px] font-bold tracking-tight">My Plans</h1>

      <label className="flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] px-3.5">
        <Search size={18} className="shrink-0 text-[var(--color-text-secondary)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps..."
          className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
        />
      </label>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter plans">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={active}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${
                active
                  ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                  : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {filteredPlans.length > 0 ? (
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          {filteredPlans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              className="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-surface-muted)]/40"
            >
              <ServiceAvatar
                name={plan.name}
                logoData={plan.logoData}
                status={plan.status}
              />
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-[15px] font-semibold ${
                    plan.status === "canceled" ? "text-[var(--color-text-secondary)]" : ""
                  }`}
                >
                  {plan.name}
                </p>
                {plan.status === "trial" ? (
                  <span className="mt-1 inline-flex rounded-full bg-[var(--color-trial-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-trial-text)]">
                    Trial · {formatTimeLeft(plan.nextChargeDate)}
                  </span>
                ) : plan.status === "active" ? (
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    {plan.billingCycle === "monthly" ? "Monthly" : "Yearly"} · Renews{" "}
                    {formatShortDate(plan.nextChargeDate)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    Canceled
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`text-[15px] font-bold tabular-nums ${
                    plan.status === "canceled" ? "text-[var(--color-text-secondary)]" : ""
                  }`}
                >
                  {formatCents(plan.priceCents, plan.currency)}
                </span>
                <ChevronRight
                  size={16}
                  className="text-[var(--color-text-secondary)]"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm text-[var(--color-text-secondary)]">
            {plans.length === 0
              ? "Your saved plans will appear here. Tap + Add to get started."
              : "No plans match your search or filter."}
          </p>
        </div>
      )}
    </section>
  );
}
