import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpDown, Check, ChevronRight, Search, X } from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";
import {
  formatCents,
  formatShortDate,
  formatTimeLeft,
  monthlyEquivalentCents,
  type Plan,
} from "../types/subscription";

type FilterOption = "all" | "trial" | "active" | "canceled";
export type SortOption = "next" | "price" | "name";

const FILTERS: { key: FilterOption; label: string }[] = [
  { key: "all", label: "All" },
  { key: "trial", label: "Trials" },
  { key: "active", label: "Active" },
  { key: "canceled", label: "Canceled" },
];

const SORT_OPTIONS: { key: SortOption; label: string; description: string }[] = [
  { key: "next", label: "Next charge", description: "Soonest renewal first" },
  { key: "price", label: "Highest price", description: "Monthly cost, high to low" },
  { key: "name", label: "Name A–Z", description: "Alphabetical order" },
];

export function sortPlans(plans: readonly Plan[], sortBy: SortOption): Plan[] {
  const copy = [...plans];
  const compareNames = (a: Plan, b: Plan) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

  if (sortBy === "name") {
    return copy.sort((a, b) => {
      const byName = compareNames(a, b);
      return byName !== 0 ? byName : a.nextChargeDate.localeCompare(b.nextChargeDate);
    });
  }

  if (sortBy === "price") {
    return copy.sort((a, b) => {
      const monthlyDiff =
        monthlyEquivalentCents(b.priceCents, b.billingCycle) -
        monthlyEquivalentCents(a.priceCents, a.billingCycle);
      if (monthlyDiff !== 0) return monthlyDiff;
      const rawDiff = b.priceCents - a.priceCents;
      if (rawDiff !== 0) return rawDiff;
      return compareNames(a, b);
    });
  }

  // Default: Next charge soonest first (canceled plans placed cleanly at the bottom).
  return copy.sort((a, b) => {
    const aCanceled = a.status === "canceled" ? 1 : 0;
    const bCanceled = b.status === "canceled" ? 1 : 0;
    if (aCanceled !== bCanceled) return aCanceled - bCanceled;
    if (aCanceled === 1) return compareNames(a, b);
    const byDate = a.nextChargeDate.localeCompare(b.nextChargeDate);
    return byDate !== 0 ? byDate : compareNames(a, b);
  });
}

interface MyPlansProps {
  plans: Plan[];
  onSelectPlan: (planId: string) => void;
}

export function MyPlans({ plans, onSelectPlan }: MyPlansProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterOption>("all");
  const [sortBy, setSortBy] = useState<SortOption>("next");
  const [sortOpen, setSortOpen] = useState(false);

  useModalBackHandler(sortOpen, () => setSortOpen(false));

  const activeSort = SORT_OPTIONS.find((item) => item.key === sortBy) ?? SORT_OPTIONS[0];

  const filteredPlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = plans.filter((plan) => {
      if (filter !== "all" && plan.status !== filter) return false;
      if (q && !plan.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return sortPlans(matched, sortBy);
  }, [plans, query, filter, sortBy]);

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-5">
      <div className="flex min-h-[44px] items-center justify-between gap-2">
        <h1 className="text-[28px] font-bold tracking-tight">My Plans</h1>
        <button
          type="button"
          aria-label="Sort plans"
          aria-haspopup="listbox"
          aria-expanded={sortOpen}
          onClick={() => {
            triggerHaptic();
            setSortOpen(true);
          }}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold text-[var(--color-text)] shadow-[var(--shadow-card)] transition-transform active:scale-[0.97]"
        >
          <ArrowUpDown size={14} className="text-[var(--color-accent)]" />
          <span>{activeSort.label}</span>
        </button>
      </div>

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
              onClick={() => {
                triggerHaptic();
                setFilter(item.key);
              }}
              aria-pressed={active}
              className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition-all active:scale-[0.97] ${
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
        <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          {filteredPlans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => {
                triggerHaptic();
                onSelectPlan(plan.id);
              }}
              className="flex min-h-[72px] w-full items-center gap-3 px-4 py-3 text-left transition-all hover:bg-[var(--color-surface-muted)]/40 active:scale-[0.99] active:opacity-90"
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

      {sortOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sort-plans-title"
            className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
            onClick={() => setSortOpen(false)}
          >
            <div
              className="modal-card-enter w-full max-w-md rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
              style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 id="sort-plans-title" className="text-lg font-bold tracking-tight">
                  Sort Plans
                </h2>
                <button
                  type="button"
                  onClick={() => setSortOpen(false)}
                  aria-label="Close sort options"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                >
                  <X size={18} />
                </button>
              </div>

              <div
                role="listbox"
                aria-label="Sort order"
                className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)]"
              >
                {SORT_OPTIONS.map((option) => {
                  const selected = option.key === sortBy;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        triggerHaptic();
                        setSortBy(option.key);
                        setSortOpen(false);
                      }}
                      className={`flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                        selected ? "bg-[var(--color-accent-soft)]" : ""
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--color-text)]">
                          {option.label}
                        </p>
                        <p className="text-xs text-[var(--color-text-secondary)]">
                          {option.description}
                        </p>
                      </div>
                      {selected && (
                        <Check size={18} className="shrink-0 text-[var(--color-accent)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
