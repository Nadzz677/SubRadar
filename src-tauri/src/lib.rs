mod commands;
mod db;
mod models;
mod notifications;
mod parser;

use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Failed to resolve app data directory: {e}"))?;
            let db_path = data_dir.join("subradar.db");
            let conn = db::init_database(&db_path)?;
            app.manage(db::DbState(std::sync::Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_plans,
            commands::upsert_plan,
            commands::mark_canceled,
            commands::advance_plan_cycle,
            commands::resume_plan,
            commands::delete_plan,
            commands::parse_receipt_email,
            commands::get_settings,
            commands::update_settings,
            commands::get_alert_history,
            commands::dismiss_alert,
            commands::clear_alert_history,
            commands::export_backup,
            commands::import_backup,
            commands::import_backup_json,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SubRadar");
}
