import { invoke } from "@tauri-apps/api/core";
import type {
  AppSettings,
  BackupPayload,
  ParsedReceiptDraft,
  Plan,
  UpsertPlanInput,
} from "../types/subscription";

export function getPlans(): Promise<Plan[]> {
  return invoke<Plan[]>("get_plans");
}

export function upsertPlan(input: UpsertPlanInput): Promise<Plan> {
  return invoke<Plan>("upsert_plan", { input });
}

export function markCanceled(id: string): Promise<Plan> {
  return invoke<Plan>("mark_canceled", { id });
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

export function exportBackup(): Promise<BackupPayload> {
  return invoke<BackupPayload>("export_backup");
}

export function importBackup(payload: BackupPayload): Promise<void> {
  return invoke<void>("import_backup", { payload });
}
