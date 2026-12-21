import { useState } from "react";
import { createPortal } from "react-dom";
import { Bell, BellOff, Check, CheckCheck, History, Trash2, X } from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { useModalBackHandler } from "../lib/backStack";
import { triggerHaptic } from "../lib/native";
import {
  addDaysToIsoDate,
  daysUntilDate,
  formatCents,
  formatShortDate,
  type AlertHistoryEntry,
  type AppSettings,
  type Plan,
} from "../types/subscription";

interface AlertsProps {
  plans: Plan[];
  alertHistory: AlertHistoryEntry[];
  settings?: AppSettings;
  onSelectPlan: (planId: string) => void;
  onDismissAlert: (alertId: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
  now?: Date;
}

interface AlertRowItem {
  plan: Plan;
  alertDate: string;
  daysUntilCharge: number;
  daysUntilAlert: number;
  alertId: string | null;
  bucket: "soon" | "later";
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
  settings,
  onSelectPlan,
  onDismissAlert,
  onClearHistory,
  now,
}: AlertsProps) {
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const currentNow = now ?? new Date();
  const remindersPaused = settings ? !settings.remindersEnabled : false;
  const watchTrials = settings ? settings.watchEndingTrials : true;

  useModalBackHandler(showHistoryModal, () => setShowHistoryModal(false));

  const items: AlertRowItem[] = [];
  if (!remindersPaused) {
    for (const plan of plans) {
      if (plan.status === "canceled" || !plan.reminderEnabled) continue;
      if (plan.status === "trial" && !watchTrials) continue;

      const daysUntilCharge = daysUntilDate(plan.nextChargeDate, currentNow);
      // Only show reminders for charges due today or in the future.
      if (daysUntilCharge < 0) continue;

      const scheduledEntry = alertHistory.find(
        (entry) => entry.planId === plan.id && entry.status === "scheduled"
      );
      const latestForPlan = alertHistory.find((entry) => entry.planId === plan.id);
      if (!scheduledEntry && latestForPlan?.status === "dismissed") {
        continue;
      }

      const alertDate = addDaysToIsoDate(plan.nextChargeDate, -plan.reminderOffsetDays);
      const daysUntilAlert = daysUntilDate(alertDate, currentNow);

      const bucket: AlertRowItem["bucket"] =
        daysUntilCharge <= 2 || daysUntilAlert <= 3 ? "soon" : "later";

      items.push({
        plan,
        alertDate,
        daysUntilCharge,
        daysUntilAlert,
        alertId: scheduledEntry?.id ?? null,
        bucket,
      });
    }
  }

  const soonItems = items
    .filter((item) => item.bucket === "soon")
    .sort((a, b) => a.plan.nextChargeDate.localeCompare(b.plan.nextChargeDate));
  const laterItems = items
    .filter((item) => item.bucket === "later")
    .sort((a, b) => a.alertDate.localeCompare(b.alertDate));

  const historyItems = alertHistory.filter(
    (entry) =>
      entry.status === "sent" ||
      entry.status === "canceled" ||
      entry.status === "dismissed"
  );

  const dismissibleIds = soonItems
    .map((item) => item.alertId)
    .filter((id): id is string => id !== null);

  const handleMarkAllRead = async () => {
    for (const id of dismissibleIds) {
      await onDismissAlert(id);
    }
  };

  const handleClearHistory = async () => {
    setClearing(true);
    try {
      await onClearHistory();
      setConfirmClear(false);
      setShowHistoryModal(false);
    } finally {
      setClearing(false);
    }
  };

  const renderBadge = (item: AlertRowItem) => {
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
                  onClick={() => {
                    triggerHaptic();
                    void onDismissAlert(item.alertId!);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] transition-transform active:scale-95"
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

  const renderStatusLabel = (status: AlertHistoryEntry["status"]) => {
    if (status === "dismissed") return "Read";
    return status;
  };

  const hasActiveAlerts = soonItems.length > 0 || laterItems.length > 0;

  return (
    <section className="mx-auto max-w-md space-y-5 px-4 pt-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">Alerts</h1>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            {remindersPaused
              ? "Reminders are paused in Settings"
              : soonItems.length > 0
              ? `${soonItems.length} due soon`
              : "All reminders are up to date"}
          </p>
        </div>
        {dismissibleIds.length > 1 && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              void handleMarkAllRead();
            }}
            className="mt-1 inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-surface-muted)] px-3 text-xs font-semibold text-[var(--color-text)] transition-transform active:scale-95"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        )}
      </div>

      {remindersPaused ? (
        <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-8 text-center shadow-[var(--shadow-card)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
            <BellOff size={22} />
          </div>
          <p className="mt-3 text-sm font-semibold">Reminders are paused</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            Turn on Trial &amp; renewal alerts in Settings to resume reminders.
          </p>
        </div>
      ) : !hasActiveAlerts ? (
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
          {renderGroup("Due Soon", soonItems, "text-[var(--color-trial)]")}
          {renderGroup("Upcoming", laterItems)}
        </>
      )}

      {historyItems.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
              History
            </h2>
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                setConfirmClear(false);
                setShowHistoryModal(true);
              }}
              className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold text-[var(--color-accent)] active:opacity-75"
            >
              <History size={13} />
              View all ({historyItems.length})
            </button>
          </div>
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
            {historyItems.slice(0, 4).map((entry) => (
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
                  {renderStatusLabel(entry.status)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showHistoryModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="alert-history-title"
            className="modal-backdrop-enter fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px]"
            onClick={() => setShowHistoryModal(false)}
          >
            <div
              className="modal-card-enter flex max-h-[82vh] w-full max-w-md flex-col rounded-t-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]"
              style={{ paddingBottom: "calc(18px + var(--safe-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 id="alert-history-title" className="text-lg font-bold tracking-tight">
                  Alert History ({historyItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  aria-label="Close alert history"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">
                <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)]">
                  {historyItems.map((entry) => (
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
                        {renderStatusLabel(entry.status)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {confirmClear ? (
                <div className="mt-3 space-y-2.5 rounded-[var(--radius-control)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-3">
                  <p className="text-center text-xs font-medium text-[var(--color-danger)]">
                    Clear all alert history?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[42px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-text)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={clearing}
                      onClick={() => void handleClearHistory()}
                      className="min-h-[42px] rounded-xl bg-[var(--color-danger)] text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {clearing ? "Clearing..." : "Clear"}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="mt-3 flex min-h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] text-sm font-semibold text-[var(--color-danger)]"
                >
                  <Trash2 size={16} />
                  Clear History
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
