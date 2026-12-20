import { useState } from "react";
import { BarChart3, ChevronRight, PieChart } from "lucide-react";
import { SubRadarLogo } from "../components/SubRadarLogo";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { getPlanColor } from "../data/servicePresets";
import {
  calculateSpendingShares,
  calculateSpendingTotals,
  daysUntilDate,
  formatCents,
  formatShortDate,
  formatTimeLeft,
  type AppSettings,
  type Plan,
} from "../types/subscription";

type SpendPeriod = "monthly" | "yearly";
type ChartMode = "bar" | "pie";

interface HomeProps {
  plans: Plan[];
  settings: AppSettings;
  onSelectPlan: (planId: string) => void;
  onCancelPlan: (plan: Plan) => void;
  onAddPlan: () => void;
}

interface BarSegment {
  key: string;
  label: string;
  amountCents: number;
  percent: number;
  color: string;
}

function SpendingDonut({
  segments,
  totalCents,
  selectedKey,
  onSelect,
}: {
  segments: BarSegment[];
  totalCents: number;
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <svg
      viewBox="0 0 100 100"
      className="h-[104px] w-[104px] shrink-0 -rotate-90"
      role="img"
      aria-label="Spending pie chart"
    >
      <circle
        cx="50"
        cy="50"
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="15"
      />
      {segments.map((seg) => {
        const fraction = totalCents > 0 ? seg.amountCents / totalCents : 0;
        const dash = fraction * circumference;
        const gap = segments.length > 1 ? 1.5 : 0;
        const dashArray = `${Math.max(0.5, dash - gap)} ${circumference}`;
        const dashOffset = -offsetAccum;
        offsetAccum += dash;
        const isSelected = selectedKey === seg.key;

        return (
          <circle
            key={seg.key}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth={isSelected ? 18 : 15}
            strokeDasharray={dashArray}
            strokeDashoffset={dashOffset}
            className="cursor-pointer transition-all duration-200"
            onClick={() => onSelect(seg.key)}
          />
        );
      })}
    </svg>
  );
}

export function Home({
  plans,
  settings,
  onSelectPlan,
  onCancelPlan,
  onAddPlan,
}: HomeProps) {
  const [period, setPeriod] = useState<SpendPeriod>("monthly");
  const [chartMode, setChartMode] = useState<ChartMode>("bar");
  const [selectedSliceKey, setSelectedSliceKey] = useState<string | null>(null);

  const totals = calculateSpendingTotals(plans, settings.currency);
  const shares = calculateSpendingShares(plans, settings.currency);
  const multiplier = period === "yearly" ? 12 : 1;

  const endingSoonTrials = plans
    .filter((p) => p.status === "trial" && daysUntilDate(p.nextChargeDate) <= 7)
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));

  const comingUpNext = plans
    .filter((p) => p.status === "active")
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate))
    .slice(0, 6);

  const nextDuePlan = comingUpNext[0] ?? null;

  const segments: BarSegment[] = (() => {
    const mapped = shares.map((item) => ({
      key: item.planId,
      label: item.name,
      amountCents: item.monthlyCents * multiplier,
      percent: item.percent,
      color: getPlanColor(item.name, item.logoData),
    }));
    if (mapped.length <= 4) return mapped;

    const top = mapped.slice(0, 3);
    const rest = mapped.slice(3);
    const otherCents = rest.reduce((sum, item) => sum + item.amountCents, 0);
    const grandTotal = mapped.reduce((sum, item) => sum + item.amountCents, 0);
    return [
      ...top,
      {
        key: "other",
        label: "Other",
        amountCents: otherCents,
        percent: grandTotal > 0 ? Math.round((otherCents * 100) / grandTotal) : 0,
        color: "rgba(255, 255, 255, 0.55)",
      },
    ];
  })();

  const totalBarCents = segments.reduce((sum, seg) => sum + seg.amountCents, 0);
  const displayTotalCents =
    period === "yearly" ? totals.yearlyCents : totals.monthlyCents;
  const secondaryTotalLabel = period === "yearly" ? "Monthly" : "Yearly";
  const secondaryTotalCents =
    period === "yearly" ? totals.monthlyCents : totals.yearlyCents;

  const selectedSegment = segments.find((seg) => seg.key === selectedSliceKey) ?? null;

  const handleSliceToggle = (key: string) => {
    setSelectedSliceKey((prev) => (prev === key ? null : key));
  };

  return (
    <section className="mx-auto max-w-md space-y-6 px-4 pt-5">
      <header className="flex min-h-[44px] items-center gap-2.5">
        <SubRadarLogo size={38} />
        <h1 className="text-[22px] font-bold tracking-tight">SubRadar</h1>
      </header>

      {/* Style A — Interactive Bold Accent Hero Card */}
      <div
        className="relative overflow-hidden rounded-[24px] p-5 shadow-[var(--shadow-fab)]"
        style={{
          background:
            "linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-hover) 100%)",
          color: "var(--color-accent-contrast)",
        }}
      >
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full"
          style={{
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--color-accent-contrast) 18%, transparent) 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />

        <div className="relative space-y-4">
          {/* Header + Period/Chart Controls */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className="text-xs font-medium tracking-wide"
                style={{
                  color: "color-mix(in srgb, var(--color-accent-contrast) 80%, transparent)",
                }}
              >
                {period === "yearly" ? "Yearly spending" : "Monthly spending"}
              </p>
              <p className="mt-1 text-[38px] font-bold leading-none tracking-tight tabular-nums">
                {formatCents(displayTotalCents, settings.currency)}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <div
                role="group"
                aria-label="Spending period"
                className="inline-flex rounded-full p-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--color-accent-contrast) 16%, transparent)",
                }}
              >
                {(["monthly", "yearly"] as SpendPeriod[]).map((opt) => {
                  const active = period === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPeriod(opt)}
                      className="min-h-[28px] rounded-full px-2.5 transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: "var(--color-accent-contrast)",
                              color: "var(--color-accent)",
                            }
                          : { color: "var(--color-accent-contrast)" }
                      }
                    >
                      {opt === "monthly" ? "Mo" : "Yr"}
                    </button>
                  );
                })}
              </div>

              {segments.length > 0 && (
                <div
                  role="group"
                  aria-label="Chart view"
                  className="inline-flex rounded-full p-0.5"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--color-accent-contrast) 16%, transparent)",
                  }}
                >
                  <button
                    type="button"
                    aria-label="Bar chart view"
                    aria-pressed={chartMode === "bar"}
                    onClick={() => setChartMode("bar")}
                    className="flex h-[26px] w-7 items-center justify-center rounded-full transition-colors"
                    style={
                      chartMode === "bar"
                        ? {
                            backgroundColor: "var(--color-accent-contrast)",
                            color: "var(--color-accent)",
                          }
                        : { color: "var(--color-accent-contrast)" }
                    }
                  >
                    <BarChart3 size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Pie chart view"
                    aria-pressed={chartMode === "pie"}
                    onClick={() => setChartMode("pie")}
                    className="flex h-[26px] w-7 items-center justify-center rounded-full transition-colors"
                    style={
                      chartMode === "pie"
                        ? {
                            backgroundColor: "var(--color-accent-contrast)",
                            color: "var(--color-accent)",
                          }
                        : { color: "var(--color-accent-contrast)" }
                    }
                  >
                    <PieChart size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {totals.endingSoonTrialsCount > 0 && (
            <div>
              <span
                className="inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--color-trial-soft)",
                  color: "var(--color-trial-text)",
                }}
              >
                {totals.endingSoonTrialsCount}{" "}
                {totals.endingSoonTrialsCount === 1 ? "trial" : "trials"} ending soon
              </span>
            </div>
          )}

          {segments.length > 0 && totalBarCents > 0 && (
            chartMode === "bar" ? (
              <div className="space-y-2">
                <div
                  className="flex h-2 w-full overflow-hidden rounded-full p-[1px]"
                  style={{
                    backgroundColor:
                      "color-mix(in srgb, var(--color-accent-contrast) 22%, transparent)",
                  }}
                  aria-label="Spending breakdown"
                >
                  {segments.map((seg) => (
                    <span
                      key={seg.key}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                      style={{
                        width: `${Math.max(4, Math.round((seg.amountCents * 100) / totalBarCents))}%`,
                        backgroundColor: seg.color,
                        boxShadow: "0 0 0 1px rgba(255, 255, 255, 0.35) inset",
                      }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {segments.map((seg) => (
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
            ) : (
              <div className="flex items-center gap-4 pt-1">
                <div className="relative flex items-center justify-center">
                  <SpendingDonut
                    segments={segments}
                    totalCents={totalBarCents}
                    selectedKey={selectedSliceKey}
                    onSelect={handleSliceToggle}
                  />
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xs font-bold tabular-nums leading-tight">
                      {selectedSegment ? `${selectedSegment.percent}%` : `${segments.length}`}
                    </span>
                    <span className="max-w-[54px] truncate text-[9px] opacity-80">
                      {selectedSegment ? selectedSegment.label : "plans"}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  {segments.map((seg) => {
                    const active = selectedSliceKey === seg.key;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onClick={() => handleSliceToggle(seg.key)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-[11.5px] transition-colors ${
                          active ? "bg-white/15" : ""
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/50"
                            style={{ backgroundColor: seg.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{seg.label}</span>
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums opacity-90">
                          {formatCents(seg.amountCents, settings.currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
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
                {secondaryTotalLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
                {formatCents(secondaryTotalCents, settings.currency)}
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
            {comingUpNext.map((plan) => (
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
                  <p className="mt-0.5 truncate text-xs font-medium text-[var(--color-text-secondary)]">
                    {plan.billingCycle === "monthly" ? "Monthly" : "Yearly"}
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
