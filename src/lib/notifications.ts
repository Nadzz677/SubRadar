import {
  cancel,
  channels,
  createChannel,
  Importance,
  isPermissionGranted,
  requestPermission,
  Schedule,
  sendNotification,
  Visibility,
} from "@tauri-apps/plugin-notification";
import { isTauriRuntime } from "./commands";
import {
  addDaysToIsoDate,
  formatCents,
  parseIsoLocalDate,
  reminderOffsetLabel,
  type AppSettings,
  type Plan,
} from "../types/subscription";

export const REMINDERS_CHANNEL_ID = "subradar_reminders";
const REMINDERS_CHANNEL_NAME = "Plan & Trial Reminders";

/** Deterministic positive 32-bit integer notification ID derived from a plan ID. */
export function planNotificationId(planId: string): number {
  let hash = 2166136261;
  for (let i = 0; i < planId.length; i += 1) {
    hash ^= planId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = hash & 0x7fffffff;
  return positive === 0 ? 1 : positive;
}

export async function ensureReminderChannel(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const existing = await channels();
    if (existing.some((channel) => channel.id === REMINDERS_CHANNEL_ID)) {
      return;
    }
    await createChannel({
      id: REMINDERS_CHANNEL_ID,
      name: REMINDERS_CHANNEL_NAME,
      description: "Alerts before free trials or plans charge.",
      importance: Importance.High,
      visibility: Visibility.Private,
      vibration: true,
    });
  } catch {
    // Desktop platforms do not expose Android notification channels.
  }
}

export async function checkNotificationPermissionGranted(): Promise<boolean> {
  if (!isTauriRuntime()) return true;
  try {
    return await isPermissionGranted();
  } catch {
    return true;
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isTauriRuntime()) return false;
  try {
    const granted = await isPermissionGranted();
    if (granted) return true;
    const permission = await requestPermission();
    return permission === "granted";
  } catch {
    return false;
  }
}

export async function cancelReminderForPlan(planId: string): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await cancel([planNotificationId(planId)]);
  } catch {
    // Ignore if no pending notification exists for this ID.
  }
}

export async function scheduleReminderForPlan(
  plan: Plan,
  settings: AppSettings
): Promise<boolean> {
  if (!isTauriRuntime()) return false;

  const id = planNotificationId(plan.id);
  await cancelReminderForPlan(plan.id);

  if (!settings.remindersEnabled || !plan.reminderEnabled || plan.status === "canceled") {
    return false;
  }
  if (plan.status === "trial" && !settings.watchEndingTrials) {
    return false;
  }

  const permitted = await ensureNotificationPermission();
  if (!permitted) return false;

  await ensureReminderChannel();

  const triggerIso = addDaysToIsoDate(plan.nextChargeDate, -plan.reminderOffsetDays);
  const triggerDate = parseIsoLocalDate(triggerIso);
  triggerDate.setHours(9, 0, 0, 0);

  // If the scheduled morning has already passed, skip scheduling a stale past alert.
  if (triggerDate.getTime() <= Date.now()) {
    return false;
  }

  const price = formatCents(plan.priceCents, plan.currency);
  const title =
    plan.status === "trial"
      ? `${plan.name} trial ends soon`
      : `${plan.name} renews soon`;
  const body =
    plan.status === "trial"
      ? `${price} after trial · ${reminderOffsetLabel(plan.reminderOffsetDays)}`
      : `${price} scheduled · ${reminderOffsetLabel(plan.reminderOffsetDays)}`;

  try {
    sendNotification({
      id,
      channelId: REMINDERS_CHANNEL_ID,
      title,
      body,
      schedule: Schedule.at(triggerDate, false, true),
      autoCancel: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function rescheduleAllReminders(
  plans: Plan[],
  settings: AppSettings
): Promise<void> {
  if (!isTauriRuntime()) return;
  for (const plan of plans) {
    await scheduleReminderForPlan(plan, settings);
  }
}
