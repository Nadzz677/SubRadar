import { useState } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  ChevronRight,
  Clock,
  ExternalLink,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { openSafeHttpsUrl } from "../lib/links";
import { triggerHaptic } from "../lib/native";
import {
  formatCents,
  formatShortDate,
  formatTimeLeft,
  reminderOffsetLabel,
  yearlyEquivalentCents,
  type Plan,
} from "../types/subscription";

interface PlanDetailsProps {
  plan: Plan;
  onBack: () => void;
  onEdit: (plan: Plan) => void;
  onMarkCanceled: (plan: Plan) => Promise<void>;
  onAdvanceCycle?: (plan: Plan) => Promise<void>;
  onResumePlan?: (plan: Plan) => Promise<void>;
  onDelete: (plan: Plan) => Promise<void>;
  onToggleReminder: (plan: Plan, enabled: boolean) => Promise<void>;
}

export function PlanDetails({
  plan,
  onBack,
  onEdit,
  onMarkCanceled,
  onAdvanceCycle,
  onResumePlan,
  onDelete,
  onToggleReminder,
}: PlanDetailsProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleOpenCancel = async () => {
    if (!plan.cancelUrl) {
      setError("No cancel link saved for this plan. Tap Edit to add one.");
      return;
    }
    setError(null);
    try {
      await openSafeHttpsUrl(plan.cancelUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open cancel page.");
    }
  };

  const handleMarkCanceled = async () => {
    setError(null);
    setBusy(true);
    try {
      await onMarkCanceled(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update this plan.");
    } finally {
      setBusy(false);
    }
  };

  const handleAdvanceCycle = async () => {
    if (!onAdvanceCycle) return;
    setError(null);
    setBusy(true);
    try {
      await onAdvanceCycle(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not advance renewal date.");
    } finally {
      setBusy(false);
    }
  };

  const handleResumePlan = async () => {
    if (!onResumePlan) return;
    setError(null);
    setBusy(true);
    try {
      await onResumePlan(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resume this plan.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    setBusy(true);
    try {
      await onDelete(plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this plan.");
      setBusy(false);
    }
  };

  const yearlyCents = yearlyEquivalentCents(plan.priceCents, plan.billingCycle);

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-4">
      <header className="flex min-h-[44px] items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to plans"
          className="flex h-11 w-11 -ml-2 items-center justify-center rounded-full text-[var(--color-text)]"
        >
          <ArrowLeft size={21} />
        </button>
        <h1 className="text-xl font-bold tracking-tight">Plan Details</h1>
      </header>

      <div className="flex flex-col items-center rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-6 text-center shadow-[var(--shadow-card)]">
        <ServiceAvatar
          name={plan.name}
          logoData={plan.logoData}
          status={plan.status}
          size="lg"
        />
        <h2 className="mt-3.5 text-xl font-bold tracking-tight">{plan.name}</h2>

        {plan.status === "trial" && (
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-trial-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-trial-text)]">
            <Clock size={13} />
            Trial · {formatTimeLeft(plan.nextChargeDate)}
          </span>
        )}
        {plan.status === "canceled" && (
          <span className="mt-2 inline-flex rounded-full bg-[var(--color-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            Canceled
          </span>
        )}

        <p className="mt-2.5 text-base font-medium text-[var(--color-text-secondary)]">
          {formatCents(plan.priceCents, plan.currency)} /{" "}
          {plan.billingCycle === "monthly" ? "month" : "year"}
        </p>
      </div>

      <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
        <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => onEdit(plan)}
            className="flex min-w-0 flex-1 flex-col text-left"
          >
            <span className="text-sm font-semibold">Reminder</span>
            <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs font-medium text-[var(--color-accent)]">
              {reminderOffsetLabel(plan.reminderOffsetDays)}
              <ChevronRight size={13} />
            </span>
          </button>
          <ToggleSwitch
            checked={plan.reminderEnabled && plan.status !== "canceled"}
            disabled={plan.status === "canceled"}
            onChange={(next) => {
              if (plan.status === "canceled") return;
              void onToggleReminder(plan, next);
            }}
            label="Toggle plan reminder"
          />
        </div>

        <div className="flex min-h-[52px] items-center justify-between px-4 text-sm">
          <span className="text-[var(--color-text-secondary)]">Yearly Cost</span>
          <span className="font-semibold">
            {formatCents(yearlyCents, plan.currency)}
          </span>
        </div>

        <div className="flex min-h-[52px] items-center justify-between px-4 text-sm">
          <span className="text-[var(--color-text-secondary)]">Next Charge</span>
          <span className="font-semibold">
            {plan.status === "canceled" ? "Stopped" : formatShortDate(plan.nextChargeDate)}
          </span>
        </div>

        <div className="flex min-h-[52px] items-center justify-between px-4 text-sm">
          <span className="text-[var(--color-text-secondary)]">Billing Cycle</span>
          <span className="font-semibold capitalize">{plan.billingCycle}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            if (plan.cancelUrl) {
              void handleOpenCancel();
            } else {
              onEdit(plan);
            }
          }}
          className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors hover:bg-[var(--color-surface-muted)]/40 active:opacity-85"
        >
          <span className="shrink-0 text-[var(--color-text-secondary)]">Cancel Link</span>
          {plan.cancelUrl ? (
            <span
              title={plan.cancelUrl}
              className="flex min-w-0 items-center gap-1.5 font-medium text-[var(--color-accent)]"
            >
              <span className="truncate">
                {plan.cancelUrl.replace(/^https:\/\//i, "").replace(/\/$/, "")}
              </span>
              <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
            </span>
          ) : (
            <span className="flex items-center gap-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
              Not added
              <ChevronRight size={14} aria-hidden="true" />
            </span>
          )}
        </button>

        {plan.notes && (
          <div className="px-4 py-3.5 text-sm">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">Notes</p>
            <p className="mt-1 leading-relaxed text-[var(--color-text)]">{plan.notes}</p>
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {plan.status === "canceled" && onResumePlan && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              triggerHaptic();
              void handleResumePlan();
            }}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)] transition-all hover:bg-[var(--color-accent-hover)] active:scale-[0.985] disabled:opacity-60"
          >
            <RotateCcw size={16} />
            Resume Plan
          </button>
        )}

        {plan.status === "active" && onAdvanceCycle && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              triggerHaptic();
              void handleAdvanceCycle();
            }}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-accent)] shadow-[var(--shadow-card)] transition-transform active:scale-[0.985] disabled:opacity-60"
          >
            <CalendarCheck size={16} />
            Mark Renewed ({plan.billingCycle === "yearly" ? "+1 yr" : "+1 mo"})
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            void handleOpenCancel();
          }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] text-sm font-semibold text-[var(--color-danger)] transition-all active:scale-[0.985] active:opacity-85"
        >
          Open Cancel Page
          <ExternalLink size={16} />
        </button>

        {plan.status !== "canceled" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              triggerHaptic();
              void handleMarkCanceled();
            }}
            className="min-h-[50px] w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text)] shadow-[var(--shadow-card)] transition-transform active:scale-[0.985] disabled:opacity-60"
          >
            Mark as Canceled
          </button>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger)]"
        >
          {error}
        </p>
      )}

      {confirmingDelete ? (
        <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-danger-border)] bg-[var(--color-danger-soft)] p-4">
          <p className="text-center text-sm font-medium text-[var(--color-danger)]">
            Remove {plan.name} from SubRadar?
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="min-h-[44px] rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text)]"
            >
              Keep
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="min-h-[44px] rounded-[var(--radius-control)] bg-[var(--color-danger)] text-sm font-semibold text-white disabled:opacity-60"
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-6 py-2">
          <button
            type="button"
            onClick={() => onEdit(plan)}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-semibold text-[var(--color-accent)]"
          >
            <Pencil size={15} />
            Edit
          </button>
          <span className="h-5 w-px bg-[var(--color-border)]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-semibold text-[var(--color-danger)]"
          >
            <Trash2 size={15} />
            Remove
          </button>
        </div>
      )}
    </section>
  );
}
