import { SubRadarLogo } from "../components/SubRadarLogo";
import { ServiceAvatar } from "../components/ServiceAvatar";
import {
  calculateSpendingTotals,
  daysUntilDate,
  formatCents,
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

  const endingSoonTrials = plans
    .filter((p) => p.status === "trial" && daysUntilDate(p.nextChargeDate) <= 7)
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));

  const comingUpNext = plans
    .filter((p) => p.status === "active")
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate))
    .slice(0, 6);

  return (
    <section className="mx-auto max-w-md space-y-6 px-4 pt-5">
      <header className="flex min-h-[44px] items-center gap-2.5">
        <SubRadarLogo size={38} />
        <h1 className="text-[22px] font-bold tracking-tight">SubRadar</h1>
      </header>

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]">
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          Monthly spending
        </p>
        <p className="mt-1.5 text-[42px] font-bold leading-none tracking-tight">
          {formatCents(totals.monthlyCents, settings.currency)}
        </p>
        <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
          <span>{formatCents(totals.yearlyCents, settings.currency)} / yr</span>
          {totals.endingSoonTrialsCount > 0 && (
            <>
              <span className="mx-2 text-[var(--color-border)]">·</span>
              <span className="font-semibold text-[var(--color-trial)]">
                {totals.endingSoonTrialsCount}{" "}
                {totals.endingSoonTrialsCount === 1 ? "trial" : "trials"} ending soon
              </span>
            </>
          )}
        </p>
        {totals.otherCurrencyCount > 0 && (
          <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
            {totals.otherCurrencyCount} active{" "}
            {totals.otherCurrencyCount === 1 ? "plan uses" : "plans use"} another currency.
          </p>
        )}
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
          <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {comingUpNext.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => onSelectPlan(plan.id)}
                className="flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--color-surface-muted)]/40"
              >
                <ServiceAvatar
                  name={plan.name}
                  logoData={plan.logoData}
                  status="active"
                />
                <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
                  {plan.name}
                </span>
                <div className="shrink-0 text-right">
                  <p className="text-[15px] font-bold">
                    {formatCents(plan.priceCents, plan.currency)}
                  </p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {formatShortDate(plan.nextChargeDate)}
                  </p>
                </div>
              </button>
            ))}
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
