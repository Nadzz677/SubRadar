import { Bell, Check, CheckCheck } from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import {
  addDaysToIsoDate,
  daysUntilDate,
  formatCents,
  formatShortDate,
  type AlertHistoryEntry,
  type Plan,
} from "../types/subscription";

interface AlertsProps {
  plans: Plan[];
  alertHistory: AlertHistoryEntry[];
  onSelectPlan: (planId: string) => void;
  onDismissAlert: (alertId: string) => Promise<void>;
  now?: Date;
}

interface AlertRowItem {
  plan: Plan;
  alertDate: string;
  daysUntilCharge: number;
  daysUntilAlert: number;
  alertId: string | null;
  bucket: "past" | "soon" | "later";
}

function shortOffsetLabel(offsetDays: number): string {
  const safe = Math.max(0, Math.trunc(offsetDays));
  if (safe === 0) return "same day";
  if (safe === 7) return "1 wk before";
  return `${safe}d before`;
}

export function Alerts({
  plans,
  alertHistory,
  onSelectPlan,
  onDismissAlert,
  now,
}: AlertsProps) {
  const currentNow = now ?? new Date();

  const items: AlertRowItem[] = [];
  for (const plan of plans) {
    if (plan.status === "canceled" || !plan.reminderEnabled) continue;

    const scheduledEntry = alertHistory.find(
      (entry) => entry.planId === plan.id && entry.status === "scheduled"
    );
    const alertDate = addDaysToIsoDate(plan.nextChargeDate, -plan.reminderOffsetDays);
    const daysUntilCharge = daysUntilDate(plan.nextChargeDate, currentNow);
    const daysUntilAlert = daysUntilDate(alertDate, currentNow);

    // If the plan's latest scheduled reminder was already dismissed and there is no new
    // scheduled entry, keep it tucked in Recent instead of repeating in active buckets.
    const latestForPlan = alertHistory.find((entry) => entry.planId === plan.id);
    if (!scheduledEntry && latestForPlan?.status === "dismissed") {
      continue;
    }

    const bucket: AlertRowItem["bucket"] =
      daysUntilCharge < 0
        ? "past"
        : daysUntilCharge <= 2 || daysUntilAlert <= 3
        ? "soon"
        : "later";

    items.push({
      plan,
      alertDate,
      daysUntilCharge,
      daysUntilAlert,
      alertId: scheduledEntry?.id ?? null,
      bucket,
    });
  }

  const pastDueItems = items
    .filter((item) => item.bucket === "past")
    .sort((a, b) => a.plan.nextChargeDate.localeCompare(b.plan.nextChargeDate));
  const soonItems = items
    .filter((item) => item.bucket === "soon")
    .sort((a, b) => a.plan.nextChargeDate.localeCompare(b.plan.nextChargeDate));
  const laterItems = items
    .filter((item) => item.bucket === "later")
    .sort((a, b) => a.alertDate.localeCompare(b.alertDate));

  const recentHistory = alertHistory.filter(
    (entry) =>
      entry.status === "sent" ||
      entry.status === "canceled" ||
      entry.status === "dismissed"
  );

  const dismissibleIds = [...pastDueItems, ...soonItems]
    .map((item) => item.alertId)
    .filter((id): id is string => id !== null);

  const handleMarkAllRead = async () => {
    for (const id of dismissibleIds) {
      await onDismissAlert(id);
    }
  };

  const summaryParts: string[] = [];
  if (pastDueItems.length > 0) summaryParts.push(`${pastDueItems.length} past due`);
  if (soonItems.length > 0) summaryParts.push(`${soonItems.length} due soon`);

  const renderBadge = (item: AlertRowItem) => {
    if (item.bucket === "past") {
      const overdueDays = Math.abs(item.daysUntilCharge);
      return (
        <span className="shrink-0 rounded-full bg-[var(--color-danger-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-danger)]">
          {overdueDays === 1 ? "1d ago" : `${overdueDays}d ago`}
        </span>
      );
    }
    if (item.plan.status === "trial") {
      return (
        <span className="shrink-0 rounded-full bg-[var(--color-trial-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-trial-text)]">
          Trial
        </span>
      );
    }
    if (item.daysUntilCharge === 0) {
      return (
        <span className="shrink-0 rounded-full bg-[var(--color-trial-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-trial-text)]">
          Today
        </span>
      );
    }
    if (item.daysUntilCharge === 1) {
      return (
        <span className="shrink-0 rounded-full bg-[var(--color-trial-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-trial-text)]">
          Tomorrow
        </span>
      );
    }
    return null;
  };

  const renderSubtitle = (item: AlertRowItem) => {
    const offset = shortOffsetLabel(item.plan.reminderOffsetDays);
    if (item.bucket === "past") {
      return `Missed charge · ${offset}`;
    }
    if (item.daysUntilCharge === 0) {
      return `Charges today · ${offset}`;
    }
    if (item.daysUntilCharge === 1) {
      return `Charges tomorrow · ${offset}`;
    }
    if (item.daysUntilAlert <= 0) {
      return `Alert ready · ${offset}`;
    }
    return `Alert ${formatShortDate(item.alertDate)} · ${offset}`;
  };

  const renderGroup = (title: string, groupItems: AlertRowItem[], accentTitle?: string) => {
    if (groupItems.length === 0) return null;
    return (
      <div className="space-y-2">
        <h2
          className={`px-1 text-xs font-semibold uppercase tracking-wide ${
            accentTitle ?? "text-[var(--color-text-secondary)]"
          }`}
        >
          {title}
        </h2>
        <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
          {groupItems.map((item) => (
            <div
              key={item.plan.id}
              className="flex min-h-[76px] items-center gap-3 px-4 py-3"
            >
              <button
                type="button"
                onClick={() => onSelectPlan(item.plan.id)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <ServiceAvatar
                  name={item.plan.name}
                  logoData={item.plan.logoData}
                  status={item.plan.status}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[14.5px] font-semibold">
                      {item.plan.name}
                    </p>
                    {renderBadge(item)}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[var(--color-text)] tabular-nums">
                    {formatCents(item.plan.priceCents, item.plan.currency)} ·{" "}
                    {formatShortDate(item.plan.nextChargeDate)}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--color-text-secondary)]">
                    {renderSubtitle(item)}
                  </p>
                </div>
              </button>
              {item.alertId && (
                <button
                  type="button"
                  aria-label={`Mark ${item.plan.name} alert read`}
                  onClick={() => void onDismissAlert(item.alertId!)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] transition-colors active:scale-95"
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

  const hasActiveAlerts =
    pastDueItems.length > 0 || soonItems.length > 0 || laterItems.length > 0;

  return (
    <section className="mx-auto max-w-md space-y-5 px-4 pt-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">Alerts</h1>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {summaryParts.length > 0
              ? summaryParts.join(" · ")
              : "All reminders are up to date"}
          </p>
        </div>
        {dismissibleIds.length > 1 && (
          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            className="mt-1 inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-surface-muted)] px-3 text-xs font-semibold text-[var(--color-text)]"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        )}
      </div>

      {!hasActiveAlerts ? (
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
          {renderGroup("Past Due", pastDueItems, "text-[var(--color-danger)]")}
          {renderGroup("Due Soon", soonItems, "text-[var(--color-trial)]")}
          {renderGroup("Upcoming", laterItems)}
        </>
      )}

      {recentHistory.length > 0 && (
        <div className="space-y-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
            Recent
          </h2>
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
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
