import { useState } from "react";
import { BarChart3, ChevronRight, PieChart } from "lucide-react";
import { SubRadarLogo } from "../components/SubRadarLogo";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { assignDistinctColors, contrastInkForHex } from "../data/servicePresets";
import { triggerHaptic } from "../lib/native";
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
  onViewAllPlans?: () => void;
  onOpenSettings?: () => void;
  onRolloverPastPlans?: (plans: Plan[]) => Promise<void>;
}

interface ChartSegment {
  key: string;
  label: string;
  amountCents: number;
  percent: number;
  color: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
): string {
  const outerStart = polarToCartesian(cx, cy, outerR, endDeg);
  const outerEnd = polarToCartesian(cx, cy, outerR, startDeg);
  const innerStart = polarToCartesian(cx, cy, innerR, startDeg);
  const innerEnd = polarToCartesian(cx, cy, innerR, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function SpendingDonut({
  segments,
  totalCents,
  selectedKey,
  onSelect,
}: {
  segments: ChartSegment[];
  totalCents: number;
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const cx = 100;
  const cy = 100;
  const baseOuterR = 86;
  const innerR = 49;
  const labelR = (baseOuterR + innerR) / 2;

  // Handle single-plan 100% ring cleanly (360° SVG arcs collapse start/end points).
  if (segments.length === 1) {
    const only = segments[0];
    const ink = contrastInkForHex(only.color);
    return (
      <svg
        viewBox="0 0 200 200"
        className="h-[184px] w-[184px] shrink-0"
        role="img"
        aria-label="Spending pie chart"
      >
        <circle
          cx={cx}
          cy={cy}
          r={(baseOuterR + innerR) / 2}
          fill="none"
          stroke={only.color}
          strokeWidth={baseOuterR - innerR}
          className="cursor-pointer"
          onClick={() => onSelect(only.key)}
        />
        <text
          x={cx}
          y={cy - labelR}
          textAnchor="middle"
          dominantBaseline="central"
          fill={ink}
          fontSize="12"
          fontWeight="700"
          className="pointer-events-none select-none"
        >
          100%
        </text>
      </svg>
    );
  }

  let currentAngle = 0;
  const arcs = segments.map((seg) => {
    const sweep = totalCents > 0 ? (seg.amountCents / totalCents) * 360 : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    const midAngle = (startAngle + endAngle) / 2;
    const isSelected = selectedKey === seg.key;
    const outerR = isSelected ? baseOuterR + 4 : baseOuterR;
    const labelPos = polarToCartesian(cx, cy, isSelected ? labelR + 2 : labelR, midAngle);

    return {
      seg,
      path: describeDonutArc(cx, cy, outerR, innerR, startAngle, endAngle),
      labelPos,
      showLabel: seg.percent >= 8,
      ink: contrastInkForHex(seg.color),
      isSelected,
    };
  });

  return (
    <svg
      viewBox="0 0 200 200"
      className="h-[184px] w-[184px] shrink-0"
      role="img"
      aria-label="Spending pie chart"
    >
      {arcs.map(({ seg, path, isSelected }) => (
        <path
          key={seg.key}
          d={path}
          fill={seg.color}
          stroke="var(--color-surface)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          className="cursor-pointer transition-opacity duration-200"
          style={{
            opacity: selectedKey && !isSelected ? 0.55 : 1,
          }}
          onClick={() => onSelect(seg.key)}
        />
      ))}
      {arcs.map(({ seg, labelPos, showLabel, ink }) =>
        showLabel ? (
          <text
            key={`lbl-${seg.key}`}
            x={labelPos.x.toFixed(1)}
            y={labelPos.y.toFixed(1)}
            textAnchor="middle"
            dominantBaseline="central"
            fill={ink}
            fontSize="11.5"
            fontWeight="700"
            className="pointer-events-none select-none tabular-nums"
          >
            {seg.percent}%
          </text>
        ) : null
      )}
    </svg>
  );
}

export function Home({
  plans,
  settings,
  onSelectPlan,
  onCancelPlan,
  onAddPlan,
  onViewAllPlans,
  onOpenSettings,
  onRolloverPastPlans,
}: HomeProps) {
  const [period, setPeriod] = useState<SpendPeriod>("monthly");
  const [chartMode, setChartMode] = useState<ChartMode>("bar");
  const [selectedSliceKey, setSelectedSliceKey] = useState<string | null>(null);
  const [rollingOver, setRollingOver] = useState(false);

  const totals = calculateSpendingTotals(plans, settings.currency);
  const shares = calculateSpendingShares(plans, settings.currency, period);

  const endingSoonTrials = plans
    .filter((p) => p.status === "trial" && daysUntilDate(p.nextChargeDate) <= 7)
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));

  const allActiveSorted = plans
    .filter((p) => p.status === "active")
    .sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));

  const comingUpNext = allActiveSorted.slice(0, 6);
  const pastActivePlans = allActiveSorted.filter((p) => daysUntilDate(p.nextChargeDate) < 0);
  const otherCurrencyCodes = Array.from(
    new Set(
      allActiveSorted
        .filter((p) => p.currency !== settings.currency)
        .map((p) => p.currency)
    )
  );

  const nextDuePlan = comingUpNext[0] ?? null;

  const distinctColors = assignDistinctColors(
    shares.map((item) => ({ name: item.name, logoData: item.logoData }))
  );

  const segments: ChartSegment[] = shares.map((item, idx) => ({
    key: item.planId,
    label: item.name,
    amountCents: item.amountCents,
    percent: item.percent,
    color: distinctColors[idx],
  }));

  const totalBarCents = segments.reduce((sum, seg) => sum + seg.amountCents, 0);
  const displayTotalCents =
    period === "yearly" ? totals.yearlyCents : totals.monthlyCents;
  const secondaryTotalLabel = period === "yearly" ? "Monthly" : "Yearly";
  const secondaryTotalCents =
    period === "yearly" ? totals.monthlyCents : totals.yearlyCents;

  const selectedSegment = segments.find((seg) => seg.key === selectedSliceKey) ?? null;

  const handleSliceToggle = (key: string) => {
    triggerHaptic();
    setSelectedSliceKey((prev) => (prev === key ? null : key));
  };

  return (
    <section className="mx-auto max-w-md space-y-6 px-4 pt-5">
      <header className="flex min-h-[44px] items-center gap-2.5">
        <SubRadarLogo size={38} />
        <h1 className="text-[22px] font-bold tracking-tight">SubRadar</h1>
      </header>

      {/* Spending Period & Chart controls outside the insight card */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Spending period"
            className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-0.5"
          >
            {(["monthly", "yearly"] as SpendPeriod[]).map((opt) => {
              const active = period === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic();
                    setPeriod(opt);
                  }}
                  className={`min-h-[34px] rounded-full px-4 text-xs font-semibold transition-all active:scale-95 ${
                    active
                      ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                      : "text-[var(--color-text-secondary)]"
                  }`}
                >
                  {opt === "monthly" ? "Monthly" : "Yearly"}
                </button>
              );
            })}
          </div>

          {segments.length > 0 && (
            <div
              role="group"
              aria-label="Chart view"
              className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-0.5"
            >
              <button
                type="button"
                aria-label="Bar chart view"
                aria-pressed={chartMode === "bar"}
                onClick={() => {
                  triggerHaptic();
                  setChartMode("bar");
                }}
                className={`flex h-[34px] w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
                  chartMode === "bar"
                    ? "bg-[var(--color-surface)] text-[var(--color-accent)] shadow-sm"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                <BarChart3 size={15} />
              </button>
              <button
                type="button"
                aria-label="Pie chart view"
                aria-pressed={chartMode === "pie"}
                onClick={() => {
                  triggerHaptic();
                  setChartMode("pie");
                }}
                className={`flex h-[34px] w-9 items-center justify-center rounded-full transition-all active:scale-95 ${
                  chartMode === "pie"
                    ? "bg-[var(--color-surface)] text-[var(--color-accent)] shadow-sm"
                    : "text-[var(--color-text-secondary)]"
                }`}
              >
                <PieChart size={15} />
              </button>
            </div>
          )}
        </div>

        {/* Refined Editorial Surface Hero Card */}
        <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                {period === "yearly" ? "Yearly spending" : "Monthly spending"}
              </p>
              {totals.endingSoonTrialsCount > 0 && (
                <span className="shrink-0 rounded-full bg-[var(--color-trial-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-trial-text)]">
                  {totals.endingSoonTrialsCount}{" "}
                  {totals.endingSoonTrialsCount === 1 ? "trial" : "trials"} ending
                </span>
              )}
            </div>

            {/* Primary metric readout */}
            <p className="text-[40px] font-bold leading-none tracking-tight text-[var(--color-text)] tabular-nums">
              {formatCents(displayTotalCents, settings.currency)}
            </p>

          {/* Breakdown chart: Bar or Big Seamless Donut */}
          {segments.length > 0 && totalBarCents > 0 && (
            <div key={`${period}-${chartMode}`} className="chart-enter">
            {chartMode === "bar" ? (
              <div className="space-y-3 pt-1">
                <div
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]"
                  aria-label="Spending breakdown"
                >
                  {segments.map((seg) => (
                    <span
                      key={seg.key}
                      className="h-full border-r-2 border-[var(--color-surface)] last:border-r-0"
                      style={{
                        width: `${Math.max(4, Math.round((seg.amountCents * 100) / totalBarCents))}%`,
                        backgroundColor: seg.color,
                      }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {segments.map((seg) => (
                    <span
                      key={seg.key}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.color }}
                        aria-hidden="true"
                      />
                      <span className="max-w-[125px] truncate text-[var(--color-text)]">
                        {seg.label}
                      </span>
                      <span className="tabular-nums">{seg.percent}%</span>
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4 pt-1">
                <div className="flex justify-center">
                  <div className="relative flex items-center justify-center">
                    <SpendingDonut
                      segments={segments}
                      totalCents={totalBarCents}
                      selectedKey={selectedSliceKey}
                      onSelect={handleSliceToggle}
                    />
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-10 text-center">
                      {selectedSegment ? (
                        <>
                          <span className="max-w-[80px] truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
                            {selectedSegment.label}
                          </span>
                          <span className="mt-0.5 text-sm font-bold text-[var(--color-text)] tabular-nums">
                            {formatCents(selectedSegment.amountCents, settings.currency)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                            {period === "yearly" ? "Per year" : "Per month"}
                          </span>
                          <span className="mt-0.5 text-sm font-bold text-[var(--color-text)] tabular-nums">
                            {formatCents(displayTotalCents, settings.currency)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {segments.map((seg) => {
                    const active = selectedSliceKey === seg.key;
                    return (
                      <button
                        key={seg.key}
                        type="button"
                        onClick={() => handleSliceToggle(seg.key)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-all active:scale-[0.98] ${
                          active
                            ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]"
                            : "border-[var(--color-border)] bg-[var(--color-bg)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-xs font-medium text-[var(--color-text)]">
                            {seg.label}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-[var(--color-text-secondary)] tabular-nums">
                          {formatCents(seg.amountCents, settings.currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            </div>
          )}

          {/* Crisp hairline summary strip */}
          <div className="grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3.5">
            <div>
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                {secondaryTotalLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                {formatCents(secondaryTotalCents, settings.currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                Active
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--color-text)] tabular-nums">
                {totals.activeCount} {totals.activeCount === 1 ? "plan" : "plans"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                Next
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[var(--color-text)]">
                {nextDuePlan ? formatShortDate(nextDuePlan.nextChargeDate) : "—"}
              </p>
            </div>
          </div>

          {totals.otherCurrencyCount > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onOpenSettings?.();
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--color-surface-muted)]/60 px-3 py-2 text-left text-[11.5px] text-[var(--color-text-secondary)] transition-opacity active:opacity-80"
            >
              <span>
                {totals.otherCurrencyCount} active{" "}
                {totals.otherCurrencyCount === 1 ? "plan" : "plans"} in{" "}
                {otherCurrencyCodes.join(", ")} not included
              </span>
              {onOpenSettings && (
                <ChevronRight size={14} className="shrink-0 opacity-70" aria-hidden="true" />
              )}
            </button>
          )}
          </div>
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
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-lg font-bold tracking-tight">Coming Up Next</h2>
          {allActiveSorted.length > 6 && onViewAllPlans && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onViewAllPlans();
              }}
              className="inline-flex min-h-[34px] items-center gap-0.5 text-xs font-semibold text-[var(--color-accent)] active:opacity-75"
            >
              See all ({allActiveSorted.length})
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        {pastActivePlans.length > 0 && onRolloverPastPlans && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 shadow-[var(--shadow-card)]">
            <p className="text-xs text-[var(--color-text-secondary)]">
              {pastActivePlans.length}{" "}
              {pastActivePlans.length === 1 ? "renewal date has" : "renewal dates have"} passed.
            </p>
            <button
              type="button"
              disabled={rollingOver}
              onClick={() => {
                triggerHaptic();
                setRollingOver(true);
                void onRolloverPastPlans(pastActivePlans).finally(() => setRollingOver(false));
              }}
              className="min-h-[34px] shrink-0 rounded-full bg-[var(--color-accent-soft)] px-3 text-xs font-semibold text-[var(--color-accent)] active:scale-95 disabled:opacity-60"
            >
              {rollingOver ? "Updating..." : "Update dates"}
            </button>
          </div>
        )}
        {comingUpNext.length > 0 ? (
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {comingUpNext.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => {
                  triggerHaptic();
                  onSelectPlan(plan.id);
                }}
                className="flex min-h-[74px] w-full items-center gap-3 px-4 py-3 text-left transition-all hover:bg-[var(--color-surface-muted)]/40 active:scale-[0.99] active:opacity-90"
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
