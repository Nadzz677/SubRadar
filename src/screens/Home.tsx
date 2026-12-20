import { ChevronRight } from "lucide-react";
import { SubRadarLogo } from "../components/SubRadarLogo";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { getPlanColor } from "../data/servicePresets";
import {
  calculateSpendingShares,
  calculateSpendingTotals,
  daysUntilDate,
  formatCents,
  formatRelativeDue,
  formatShortDate,
  formatTimeLeft,
  type AppSettings,
  type Plan,
} from "../types/subscription";

interface HomeProps {
  plans: Plan[];
  settings: AppSettings;
  onSelectPlan: (planId: string) => void;
  onCancelPlan: (plan: Plan) => void;
  onAddPlan: () => void;
}

export function Home({
  plans,
  settings,
  onSelectPlan,
  onCancelPlan,
  onAddPlan,
}: HomeProps) {
  const totals = calculateSpendingTotals(plans, settings.currency);
  const shares = calculateSpendingShares(plans, settings.currency);

  const endingSoonTrials = plans
    .filter((p) => p.status === "trial" && daysUntilDate(p.nextChargeDate) <= 7)
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));

  const comingUpNext = plans
    .filter((p) => p.status === "active")
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate))
    .slice(0, 6);

  const nextDuePlan = comingUpNext[0] ?? null;

  // Show up to 3 top plan segments plus an "Other" remainder if more than 4 plans exist.
  const barSegments = (() => {
    if (shares.length <= 4) {
      return shares.map((item) => ({
        key: item.planId,
        label: item.name,
        monthlyCents: item.monthlyCents,
        percent: item.percent,
        color: getPlanColor(item.name, item.logoData),
      }));
    }
    const top = shares.slice(0, 3);
    const rest = shares.slice(3);
    const otherCents = rest.reduce((sum, item) => sum + item.monthlyCents, 0);
    const totalCents = shares.reduce((sum, item) => sum + item.monthlyCents, 0);
    return [
      ...top.map((item) => ({
        key: item.planId,
        label: item.name,
        monthlyCents: item.monthlyCents,
        percent: item.percent,
        color: getPlanColor(item.name, item.logoData),
      })),
      {
        key: "other",
        label: "Other",
        monthlyCents: otherCents,
        percent: totalCents > 0 ? Math.round((otherCents * 100) / totalCents) : 0,
        color: "rgba(255, 255, 255, 0.45)",
      },
    ];
  })();

  const totalBarCents = barSegments.reduce((sum, seg) => sum + seg.monthlyCents, 0);

  return (
    <section className="mx-auto max-w-md space-y-6 px-4 pt-5">
      <header className="flex min-h-[44px] items-center gap-2.5">
        <SubRadarLogo size={38} />
        <h1 className="text-[22px] font-bold tracking-tight">SubRadar</h1>
      </header>

      {/* Style A — Bold Accent Hero Card */}
      <div
        className="relative overflow-hidden rounded-[24px] p-5 shadow-[var(--shadow-fab)]"
        style={{
          background:
            "linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-hover) 100%)",
          color: "var(--color-accent-contrast)",
        }}
      >
        {/* Subtle decorative sheen */}
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full"
          style={{
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--color-accent-contrast) 18%, transparent) 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />

        <div className="relative space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p
                className="text-xs font-medium tracking-wide"
                style={{
                  color: "color-mix(in srgb, var(--color-accent-contrast) 80%, transparent)",
                }}
              >
                Monthly spending
              </p>
              <p className="mt-1 text-[40px] font-bold leading-none tracking-tight tabular-nums">
                {formatCents(totals.monthlyCents, settings.currency)}
              </p>
            </div>
            {totals.endingSoonTrialsCount > 0 && (
              <span
                className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--color-trial-soft)",
                  color: "var(--color-trial-text)",
                }}
              >
                {totals.endingSoonTrialsCount}{" "}
                {totals.endingSoonTrialsCount === 1 ? "trial" : "trials"} ending
              </span>
            )}
          </div>

          {barSegments.length > 0 && totalBarCents > 0 && (
            <div className="space-y-2">
              <div
                className="flex h-2 w-full overflow-hidden rounded-full p-[1px]"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--color-accent-contrast) 22%, transparent)",
                }}
                aria-label="Spending breakdown"
              >
                {barSegments.map((seg) => (
                  <span
                    key={seg.key}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{
                      width: `${Math.max(4, Math.round((seg.monthlyCents * 100) / totalBarCents))}%`,
                      backgroundColor: seg.color,
                      boxShadow: "0 0 0 1px rgba(255, 255, 255, 0.35) inset",
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {barSegments.map((seg) => (
                  <span
                    key={seg.key}
                    className="inline-flex items-center gap-1.5 text-[11px] font-medium"
                    style={{
                      color:
                        "color-mix(in srgb, var(--color-accent-contrast) 88%, transparent)",
                    }}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full ring-1 ring-white/40"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[110px] truncate">{seg.label}</span>
                    <span className="tabular-nums opacity-80">{seg.percent}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div
            className="grid grid-cols-3 gap-2 border-t pt-3"
            style={{
              borderColor:
                "color-mix(in srgb, var(--color-accent-contrast) 18%, transparent)",
            }}
          >
            <div>
              <p
                className="text-[11px]"
                style={{
                  color:
                    "color-mix(in srgb, var(--color-accent-contrast) 72%, transparent)",
                }}
              >
                Yearly
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
                {formatCents(totals.yearlyCents, settings.currency)}
              </p>
            </div>
            <div>
              <p
                className="text-[11px]"
                style={{
                  color:
                    "color-mix(in srgb, var(--color-accent-contrast) 72%, transparent)",
                }}
              >
                Active
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
                {totals.activeCount} {totals.activeCount === 1 ? "plan" : "plans"}
              </p>
            </div>
            <div>
              <p
                className="text-[11px]"
                style={{
                  color:
                    "color-mix(in srgb, var(--color-accent-contrast) 72%, transparent)",
                }}
              >
                Next
              </p>
              <p className="mt-0.5 text-sm font-semibold">
                {nextDuePlan ? formatShortDate(nextDuePlan.nextChargeDate) : "—"}
              </p>
            </div>
          </div>

          {totals.otherCurrencyCount > 0 && (
            <p
              className="text-[11px]"
              style={{
                color:
                  "color-mix(in srgb, var(--color-accent-contrast) 78%, transparent)",
              }}
            >
              {totals.otherCurrencyCount} active{" "}
              {totals.otherCurrencyCount === 1 ? "plan uses" : "plans use"} another currency.
            </p>
          )}
        </div>
      </div>

      {endingSoonTrials.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="px-0.5 text-lg font-bold tracking-tight">Ending Soon</h2>
          <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {endingSoonTrials.map((trial) => (
              <div
                key={trial.id}
                className="flex min-h-[72px] items-center gap-3 px-4 py-3.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectPlan(trial.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <ServiceAvatar
                    name={trial.name}
                    logoData={trial.logoData}
                    status="trial"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{trial.name}</p>
                    <p className="mt-0.5 truncate text-xs font-medium text-[var(--color-trial)]">
                      {formatCents(trial.priceCents, trial.currency)} after ·{" "}
                      {formatTimeLeft(trial.nextChargeDate)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onCancelPlan(trial)}
                  className="min-h-[44px] shrink-0 rounded-full bg-[var(--color-danger-soft)] px-4 text-xs font-semibold text-[var(--color-danger)] transition-colors"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <h2 className="px-0.5 text-lg font-bold tracking-tight">Coming Up Next</h2>
        {comingUpNext.length > 0 ? (
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {comingUpNext.map((plan) => {
              const daysLeft = daysUntilDate(plan.nextChargeDate);
              const dueSoon = daysLeft <= 1;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onSelectPlan(plan.id)}
                  className="flex min-h-[74px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-surface-muted)]/40"
                >
                  <ServiceAvatar
                    name={plan.name}
                    logoData={plan.logoData}
                    status="active"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{plan.name}</p>
                    <p
                      className={`mt-0.5 truncate text-xs font-medium ${
                        dueSoon
                          ? "text-[var(--color-trial)]"
                          : "text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {plan.billingCycle === "monthly" ? "Monthly" : "Yearly"} ·{" "}
                      {formatRelativeDue(plan.nextChargeDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="text-right">
                      <p className="text-[15px] font-bold tabular-nums">
                        {formatCents(plan.priceCents, plan.currency)}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {formatShortDate(plan.nextChargeDate)}
                      </p>
                    </div>
                    <ChevronRight
                      size={16}
                      className="text-[var(--color-text-secondary)] opacity-70"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-center shadow-[var(--shadow-card)]">
            <p className="text-sm text-[var(--color-text-secondary)]">
              No upcoming renewals yet. Add a plan to keep an eye on your next charge.
            </p>
            <button
              type="button"
              onClick={onAddPlan}
              className="mt-4 min-h-[44px] rounded-[var(--radius-control)] bg-[var(--color-accent)] px-5 text-sm font-semibold text-[var(--color-accent-contrast)]"
            >
              Add a plan
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
