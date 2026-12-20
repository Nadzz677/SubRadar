use tauri::State;

use crate::db::{DbState, CURRENT_SCHEMA_VERSION};
use crate::models::{
    validate_https_url, AppSettings, BackupPayload, ParsedReceiptDraft, Plan, UpsertPlanInput,
};
use crate::{notifications, parser};

/// Returns all saved plans. (Phase 1 contract stub.)
#[tauri::command]
pub fn get_plans(_db: State<'_, DbState>) -> Result<Vec<Plan>, String> {
    Ok(Vec::new())
}

/// Creates or updates a plan and validates inputs. (Phase 1 contract stub.)
#[tauri::command]
pub fn upsert_plan(_db: State<'_, DbState>, input: UpsertPlanInput) -> Result<Plan, String> {
    if input.name.trim().is_empty() {
        return Err("Service name is required.".to_string());
    }
    if input.price_cents < 0 {
        return Err("Price cannot be negative.".to_string());
    }
    if input.reminder_offset_days < 0 {
        return Err("Reminder timing cannot be negative.".to_string());
    }
    if let Some(ref url) = input.cancel_url {
        validate_https_url(url)?;
    }

    Err("Saving plans will be enabled in the next phase.".to_string())
}

/// Marks a plan as canceled and clears its pending reminders. (Phase 1 contract stub.)
#[tauri::command]
pub fn mark_canceled(_db: State<'_, DbState>, id: String) -> Result<Plan, String> {
    let _ = notifications::cancel_plan_reminder(&id);
    Err("Updating plan status will be enabled in the next phase.".to_string())
}

/// Deletes a plan and its scheduled reminders. (Phase 1 contract stub.)
#[tauri::command]
pub fn delete_plan(_db: State<'_, DbState>, id: String) -> Result<(), String> {
    let _ = notifications::cancel_plan_reminder(&id);
    Ok(())
}

/// Parses pasted receipt email text safely with a strict length limit.
#[tauri::command]
pub fn parse_receipt_email(raw_text: String) -> Result<ParsedReceiptDraft, String> {
    parser::parse_receipt(&raw_text)
}

/// Reads current app settings. (Phase 1 contract stub.)
#[tauri::command]
pub fn get_settings(_db: State<'_, DbState>) -> Result<AppSettings, String> {
    Ok(AppSettings::default())
}

/// Updates app settings. (Phase 1 contract stub.)
#[tauri::command]
pub fn update_settings(
    _db: State<'_, DbState>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    Ok(settings)
}

/// Exports a local backup payload. (Phase 1 contract stub.)
#[tauri::command]
pub fn export_backup(_db: State<'_, DbState>) -> Result<BackupPayload, String> {
    Ok(BackupPayload {
        schema_version: CURRENT_SCHEMA_VERSION,
        exported_at: String::new(),
        settings: AppSettings::default(),
        plans: Vec::new(),
        alert_history: Vec::new(),
    })
}

/// Imports a local backup payload. (Phase 1 contract stub.)
#[tauri::command]
pub fn import_backup(_db: State<'_, DbState>, payload: BackupPayload) -> Result<(), String> {
    if payload.schema_version > CURRENT_SCHEMA_VERSION {
        return Err("This backup was created with a newer version of SubRadar.".to_string());
    }
    Err("Restoring backups will be enabled in the next phase.".to_string())
}
