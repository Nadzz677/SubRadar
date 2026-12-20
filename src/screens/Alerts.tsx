import { Bell, Check, ChevronRight } from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import {
  addDaysToIsoDate,
  daysUntilDate,
  formatCents,
  formatShortDate,
  reminderOffsetLabel,
  type AlertHistoryEntry,
  type Plan,
} from "../types/subscription";

interface AlertsProps {
  plans: Plan[];
  alertHistory: AlertHistoryEntry[];
  onSelectPlan: (planId: string) => void;
  onDismissAlert: (alertId: string) => Promise<void>;
}

interface UpcomingItem {
  plan: Plan;
  alertDate: string;
  daysUntilAlert: number;
  alertId: string | null;
}

export function Alerts({
  plans,
  alertHistory,
  onSelectPlan,
  onDismissAlert,
}: AlertsProps) {
  const upcoming: UpcomingItem[] = plans
    .filter((plan) => plan.status !== "canceled" && plan.reminderEnabled)
    .map((plan) => {
      const alertDate = addDaysToIsoDate(plan.nextChargeDate, -plan.reminderOffsetDays);
      const matchingHistory = alertHistory.find(
        (entry) => entry.planId === plan.id && entry.status === "scheduled"
      );
      return {
        plan,
        alertDate,
        daysUntilAlert: daysUntilDate(alertDate),
        alertId: matchingHistory?.id ?? null,
      };
    })
    .sort((a, b) => a.alertDate.localeCompare(b.alertDate));

  const soonItems = upcoming.filter((item) => item.daysUntilAlert <= 3);
  const laterItems = upcoming.filter((item) => item.daysUntilAlert > 3);

  const recentHistory = alertHistory.filter(
    (entry) => entry.status === "sent" || entry.status === "canceled" || entry.status === "dismissed"
  );

  const renderUpcomingGroup = (title: string, items: UpcomingItem[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
          {title}
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          {items.map(({ plan, alertDate, daysUntilAlert, alertId }) => (
            <div
              key={plan.id}
              className="flex min-h-[72px] items-center gap-3 px-4 py-3"
            >
              <button
                type="button"
                onClick={() => onSelectPlan(plan.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <ServiceAvatar
                  name={plan.name}
                  logoData={plan.logoData}
                  status={plan.status}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{plan.name}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)]">
                    {daysUntilAlert <= 0
                      ? "Reminder due today"
                      : `Reminder ${formatShortDate(alertDate)}`}{" "}
                    · {reminderOffsetLabel(plan.reminderOffsetDays)}
                  </p>
                  <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {formatCents(plan.priceCents, plan.currency)} on{" "}
                    {formatShortDate(plan.nextChargeDate)}
                  </p>
                </div>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-[var(--color-text-secondary)]"
                  aria-hidden="true"
                />
              </button>
              {alertId && (
                <button
                  type="button"
                  aria-label={`Mark ${plan.name} alert read`}
                  onClick={() => void onDismissAlert(alertId)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                >
                  <Check size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section className="mx-auto max-w-md space-y-5 px-4 pt-5">
      <h1 className="text-[28px] font-bold tracking-tight">Alerts</h1>

      {soonItems.length === 0 && laterItems.length === 0 ? (
        <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-8 text-center shadow-[var(--shadow-card)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
            <Bell size={22} />
          </div>
          <p className="mt-3 text-sm font-semibold">All caught up</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Upcoming trial and renewal reminders will show up here automatically.
          </p>
        </div>
      ) : (
        <>
          {renderUpcomingGroup("Soon", soonItems)}
          {renderUpcomingGroup("Later", laterItems)}
        </>
      )}

      {recentHistory.length > 0 && (
        <div className="space-y-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
            Recent
          </h2>
          <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {recentHistory.slice(0, 12).map((entry) => (
              <div
                key={entry.id}
                className="flex min-h-[58px] items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{entry.planName}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {formatShortDate(entry.scheduledFor.slice(0, 10))}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-[11px] font-medium capitalize text-[var(--color-text-secondary)]">
                  {entry.status === "dismissed" ? "Read" : entry.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
