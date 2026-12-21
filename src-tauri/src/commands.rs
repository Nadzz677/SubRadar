use tauri::State;

use crate::db::{self, DbState};
use crate::models::{
    AlertHistoryEntry, AppSettings, BackupPayload, ParsedReceiptDraft, Plan, UpsertPlanInput,
};
use crate::{notifications, parser};

fn lock_db<'a>(
    db: &'a State<'_, DbState>,
) -> Result<std::sync::MutexGuard<'a, rusqlite::Connection>, String> {
    db.0.lock()
        .map_err(|_| "Local storage is temporarily busy. Please try again.".to_string())
}

#[tauri::command]
pub fn get_plans(db: State<'_, DbState>) -> Result<Vec<Plan>, String> {
    let conn = lock_db(&db)?;
    db::list_plans(&conn)
}

#[tauri::command]
pub fn upsert_plan(db: State<'_, DbState>, input: UpsertPlanInput) -> Result<Plan, String> {
    let conn = lock_db(&db)?;
    let plan = db::upsert_plan(&conn, input)?;
    let _ = notifications::schedule_plan_reminder(&plan);
    Ok(plan)
}

#[tauri::command]
pub fn mark_canceled(db: State<'_, DbState>, id: String) -> Result<Plan, String> {
    let conn = lock_db(&db)?;
    let plan = db::mark_plan_canceled(&conn, &id)?;
    let _ = notifications::cancel_plan_reminder(&plan.id);
    Ok(plan)
}

#[tauri::command]
pub fn advance_plan_cycle(db: State<'_, DbState>, id: String) -> Result<Plan, String> {
    let conn = lock_db(&db)?;
    let plan = db::advance_plan_cycle(&conn, &id)?;
    let _ = notifications::schedule_plan_reminder(&plan);
    Ok(plan)
}

#[tauri::command]
pub fn resume_plan(db: State<'_, DbState>, id: String) -> Result<Plan, String> {
    let conn = lock_db(&db)?;
    let plan = db::resume_plan(&conn, &id)?;
    let _ = notifications::schedule_plan_reminder(&plan);
    Ok(plan)
}

#[tauri::command]
pub fn delete_plan(db: State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = lock_db(&db)?;
    db::delete_plan(&conn, &id)?;
    let _ = notifications::cancel_plan_reminder(&id);
    Ok(())
}

#[tauri::command]
pub fn parse_receipt_email(raw_text: String) -> Result<ParsedReceiptDraft, String> {
    parser::parse_receipt(&raw_text)
}

#[tauri::command]
pub fn get_settings(db: State<'_, DbState>) -> Result<AppSettings, String> {
    let conn = lock_db(&db)?;
    db::get_settings(&conn)
}

#[tauri::command]
pub fn update_settings(
    db: State<'_, DbState>,
    settings: AppSettings,
) -> Result<AppSettings, String> {
    let conn = lock_db(&db)?;
    db::update_settings(&conn, settings)
}

#[tauri::command]
pub fn get_alert_history(db: State<'_, DbState>) -> Result<Vec<AlertHistoryEntry>, String> {
    let conn = lock_db(&db)?;
    db::list_alert_history(&conn)
}

#[tauri::command]
pub fn dismiss_alert(db: State<'_, DbState>, id: String) -> Result<(), String> {
    let conn = lock_db(&db)?;
    db::dismiss_alert(&conn, &id)
}

#[tauri::command]
pub fn clear_alert_history(db: State<'_, DbState>) -> Result<usize, String> {
    let conn = lock_db(&db)?;
    db::clear_alert_history(&conn)
}

#[tauri::command]
pub fn export_backup(db: State<'_, DbState>) -> Result<BackupPayload, String> {
    let conn = lock_db(&db)?;
    db::export_backup(&conn)
}

#[tauri::command]
pub fn import_backup(db: State<'_, DbState>, payload: BackupPayload) -> Result<(), String> {
    let conn = lock_db(&db)?;
    db::import_backup(&conn, payload)
}

#[tauri::command]
pub fn import_backup_json(db: State<'_, DbState>, raw_json: String) -> Result<(), String> {
    let conn = lock_db(&db)?;
    db::import_backup_json(&conn, &raw_json)
}
