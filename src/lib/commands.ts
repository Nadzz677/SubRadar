import { invoke } from "@tauri-apps/api/core";
import type {
  AlertHistoryEntry,
  AppSettings,
  BackupPayload,
  ParsedReceiptDraft,
  Plan,
  UpsertPlanInput,
} from "../types/subscription";

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

export function getPlans(): Promise<Plan[]> {
  return invoke<Plan[]>("get_plans");
}

export function upsertPlan(input: UpsertPlanInput): Promise<Plan> {
  return invoke<Plan>("upsert_plan", { input });
}

export function markCanceled(id: string): Promise<Plan> {
  return invoke<Plan>("mark_canceled", { id });
}

export function advancePlanCycle(id: string): Promise<Plan> {
  return invoke<Plan>("advance_plan_cycle", { id });
}

export function resumePlan(id: string): Promise<Plan> {
  return invoke<Plan>("resume_plan", { id });
}

export function deletePlan(id: string): Promise<void> {
  return invoke<void>("delete_plan", { id });
}

export function parseReceiptEmail(rawText: string): Promise<ParsedReceiptDraft> {
  return invoke<ParsedReceiptDraft>("parse_receipt_email", { rawText });
}

export function getSettings(): Promise<AppSettings> {
  return invoke<AppSettings>("get_settings");
}

export function updateSettings(settings: AppSettings): Promise<AppSettings> {
  return invoke<AppSettings>("update_settings", { settings });
}

export function getAlertHistory(): Promise<AlertHistoryEntry[]> {
  return invoke<AlertHistoryEntry[]>("get_alert_history");
}

export function dismissAlert(id: string): Promise<void> {
  return invoke<void>("dismiss_alert", { id });
}

export function clearAlertHistory(): Promise<number> {
  return invoke<number>("clear_alert_history");
}

export function exportBackup(): Promise<BackupPayload> {
  return invoke<BackupPayload>("export_backup");
}

export function importBackup(payload: BackupPayload): Promise<void> {
  return invoke<void>("import_backup", { payload });
}

export function importBackupJson(rawJson: string): Promise<void> {
  return invoke<void>("import_backup_json", { rawJson });
}
