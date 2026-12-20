use std::path::Path;
use std::sync::Mutex;

use rusqlite::{params, Connection};

pub const CURRENT_SCHEMA_VERSION: u32 = 1;

#[allow(dead_code)]
pub struct DbState(pub Mutex<Connection>);

/// Opens (or creates) the local database and applies pending schema migrations.
pub fn init_database(db_path: &Path) -> Result<Connection, String> {
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to prepare app data folder: {e}"))?;
    }

    let conn =
        Connection::open(db_path).map_err(|e| format!("Failed to open local database: {e}"))?;

    conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")
        .map_err(|e| format!("Failed to configure local database: {e}"))?;

    run_migrations(&conn)?;
    Ok(conn)
}

pub fn run_migrations(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY,
            applied_at TEXT NOT NULL DEFAULT (datetime('now'))
        );",
    )
    .map_err(|e| format!("Failed to create schema_migrations table: {e}"))?;

    let applied_version: u32 = conn
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migrations",
            [],
            |row| row.get(0),
        )
        .map_err(|e| format!("Failed to read schema version: {e}"))?;

    if applied_version < 1 {
        let tx = conn
            .unchecked_transaction()
            .map_err(|e| format!("Failed to start migration transaction: {e}"))?;

        tx.execute_batch(
            "CREATE TABLE IF NOT EXISTS plans (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
                currency TEXT NOT NULL CHECK (currency IN ('USD', 'MYR')),
                billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
                status TEXT NOT NULL CHECK (status IN ('trial', 'active', 'canceled')),
                next_charge_date TEXT NOT NULL,
                reminder_offset_days INTEGER NOT NULL DEFAULT 2 CHECK (reminder_offset_days >= 0),
                reminder_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminder_enabled IN (0, 1)),
                cancel_url TEXT,
                logo_data TEXT,
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'MYR')),
                theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
                default_reminder_offset_days INTEGER NOT NULL DEFAULT 2 CHECK (default_reminder_offset_days >= 0),
                reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
                watch_ending_trials INTEGER NOT NULL DEFAULT 1 CHECK (watch_ending_trials IN (0, 1)),
                onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0, 1))
            );

            INSERT OR IGNORE INTO app_settings (id) VALUES (1);

            CREATE TABLE IF NOT EXISTS alert_history (
                id TEXT PRIMARY KEY,
                plan_id TEXT NOT NULL,
                plan_name TEXT NOT NULL,
                scheduled_for TEXT NOT NULL,
                sent_at TEXT,
                status TEXT NOT NULL CHECK (status IN ('scheduled', 'sent', 'canceled')),
                FOREIGN KEY (plan_id) REFERENCES plans (id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_plans_next_charge ON plans (next_charge_date);
            CREATE INDEX IF NOT EXISTS idx_alert_history_plan_id ON alert_history (plan_id);",
        )
        .map_err(|e| format!("Failed to run migration v1: {e}"))?;

        tx.execute(
            "INSERT INTO schema_migrations (version) VALUES (?1)",
            params![1u32],
        )
        .map_err(|e| format!("Failed to record migration v1: {e}"))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit migration v1: {e}"))?;
    }

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migrations_create_core_tables_idempotently() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        run_migrations(&conn).expect("first migration run");
        run_migrations(&conn).expect("idempotent second migration run");

        let version: u32 = conn
            .query_row("SELECT MAX(version) FROM schema_migrations", [], |r| r.get(0))
            .expect("schema version");
        assert_eq!(version, CURRENT_SCHEMA_VERSION);

        let settings_rows: i64 = conn
            .query_row("SELECT COUNT(*) FROM app_settings", [], |r| r.get(0))
            .expect("settings count");
        assert_eq!(settings_rows, 1);
    }
}
