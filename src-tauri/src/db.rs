use std::path::Path;
use std::sync::Mutex;

use rusqlite::{params, Connection, OptionalExtension, Row};

use crate::models::{
    advance_date_by_cycle, advance_date_to_upcoming, generate_id, now_iso_utc, shift_iso_date,
    today_utc_date, validate_plan_fields, AlertHistoryEntry, AppSettings, BackupPayload,
    BillingCycle, Currency, Plan, PlanStatus, ThemeMode, UpsertPlanInput,
};

pub const CURRENT_SCHEMA_VERSION: u32 = 4;
pub const MAX_BACKUP_PLANS: usize = 500;
pub const MAX_BACKUP_ALERTS: usize = 2000;
pub const MAX_BACKUP_JSON_BYTES: usize = 5 * 1024 * 1024;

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

    if applied_version < 2 {
        let tx = conn
            .unchecked_transaction()
            .map_err(|e| format!("Failed to start migration v2: {e}"))?;

        tx.execute_batch(
            "CREATE TABLE IF NOT EXISTS alert_history_new (
                id TEXT PRIMARY KEY,
                plan_id TEXT NOT NULL,
                plan_name TEXT NOT NULL,
                scheduled_for TEXT NOT NULL,
                sent_at TEXT,
                status TEXT NOT NULL CHECK (status IN ('scheduled', 'sent', 'canceled', 'dismissed')),
                FOREIGN KEY (plan_id) REFERENCES plans (id) ON DELETE CASCADE
            );

            INSERT INTO alert_history_new (id, plan_id, plan_name, scheduled_for, sent_at, status)
            SELECT id, plan_id, plan_name, scheduled_for, sent_at, status FROM alert_history;

            DROP TABLE alert_history;
            ALTER TABLE alert_history_new RENAME TO alert_history;
            CREATE INDEX IF NOT EXISTS idx_alert_history_plan_id ON alert_history (plan_id);
            CREATE INDEX IF NOT EXISTS idx_alert_history_scheduled ON alert_history (scheduled_for);",
        )
        .map_err(|e| format!("Failed to run migration v2: {e}"))?;

        tx.execute(
            "INSERT INTO schema_migrations (version) VALUES (?1)",
            params![2u32],
        )
        .map_err(|e| format!("Failed to record migration v2: {e}"))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit migration v2: {e}"))?;
    }

    if applied_version < 3 {
        // Defer foreign key checks while rebuilding plans to widen the currency constraint.
        conn.execute_batch("PRAGMA foreign_keys = OFF;")
            .map_err(|e| format!("Failed to pause foreign keys for migration v3: {e}"))?;

        let tx_result = (|| -> Result<(), String> {
            let tx = conn
                .unchecked_transaction()
                .map_err(|e| format!("Failed to start migration v3: {e}"))?;

            tx.execute_batch(
                "CREATE TABLE IF NOT EXISTS plans_v3 (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
                    currency TEXT NOT NULL CHECK (currency IN ('USD','MYR','EUR','GBP','SGD','AUD','CAD','JPY','KRW','INR','IDR','PHP','THB')),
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

                INSERT INTO plans_v3 SELECT * FROM plans;
                DROP TABLE plans;
                ALTER TABLE plans_v3 RENAME TO plans;
                CREATE INDEX IF NOT EXISTS idx_plans_next_charge ON plans (next_charge_date);

                CREATE TABLE IF NOT EXISTS app_settings_v3 (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD','MYR','EUR','GBP','SGD','AUD','CAD','JPY','KRW','INR','IDR','PHP','THB')),
                    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
                    default_reminder_offset_days INTEGER NOT NULL DEFAULT 2 CHECK (default_reminder_offset_days >= 0),
                    reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
                    watch_ending_trials INTEGER NOT NULL DEFAULT 1 CHECK (watch_ending_trials IN (0, 1)),
                    onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0, 1))
                );

                INSERT INTO app_settings_v3 SELECT * FROM app_settings;
                DROP TABLE app_settings;
                ALTER TABLE app_settings_v3 RENAME TO app_settings;
                INSERT OR IGNORE INTO app_settings (id) VALUES (1);",
            )
            .map_err(|e| format!("Failed to run migration v3: {e}"))?;

            tx.execute(
                "INSERT INTO schema_migrations (version) VALUES (?1)",
                params![3u32],
            )
            .map_err(|e| format!("Failed to record migration v3: {e}"))?;

            tx.commit()
                .map_err(|e| format!("Failed to commit migration v3: {e}"))?;

            Ok(())
        })();

        let _ = conn.execute_batch("PRAGMA foreign_keys = ON;");
        tx_result?;
    }

    if applied_version < 4 {
        let tx = conn
            .unchecked_transaction()
            .map_err(|e| format!("Failed to start migration v4: {e}"))?;

        tx.execute_batch(
            "CREATE TABLE IF NOT EXISTS app_settings_v4 (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD','MYR','EUR','GBP','SGD','AUD','CAD','JPY','KRW','INR','IDR','PHP','THB')),
                theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('system','light','sage','lavender','ocean','dark','midnight','forest','espresso')),
                default_reminder_offset_days INTEGER NOT NULL DEFAULT 2 CHECK (default_reminder_offset_days >= 0),
                reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
                watch_ending_trials INTEGER NOT NULL DEFAULT 1 CHECK (watch_ending_trials IN (0, 1)),
                onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0, 1))
            );

            INSERT INTO app_settings_v4 SELECT * FROM app_settings;
            DROP TABLE app_settings;
            ALTER TABLE app_settings_v4 RENAME TO app_settings;
            INSERT OR IGNORE INTO app_settings (id) VALUES (1);",
        )
        .map_err(|e| format!("Failed to run migration v4: {e}"))?;

        tx.execute(
            "INSERT INTO schema_migrations (version) VALUES (?1)",
            params![4u32],
        )
        .map_err(|e| format!("Failed to record migration v4: {e}"))?;

        tx.commit()
            .map_err(|e| format!("Failed to commit migration v4: {e}"))?;
    }

    Ok(())
}

fn map_plan_row(row: &Row<'_>) -> rusqlite::Result<Plan> {
    let currency: String = row.get(3)?;
    let cycle: String = row.get(4)?;
    let status: String = row.get(5)?;
    let reminder_enabled: i64 = row.get(8)?;

    Ok(Plan {
        id: row.get(0)?,
        name: row.get(1)?,
        price_cents: row.get(2)?,
        currency: Currency::from_db(&currency),
        billing_cycle: BillingCycle::from_db(&cycle),
        status: PlanStatus::from_db(&status),
        next_charge_date: row.get(6)?,
        reminder_offset_days: row.get(7)?,
        reminder_enabled: reminder_enabled != 0,
        cancel_url: row.get(9)?,
        logo_data: row.get(10)?,
        notes: row.get(11)?,
        created_at: row.get(12)?,
        updated_at: row.get(13)?,
    })
}

fn map_alert_row(row: &Row<'_>) -> rusqlite::Result<AlertHistoryEntry> {
    Ok(AlertHistoryEntry {
        id: row.get(0)?,
        plan_id: row.get(1)?,
        plan_name: row.get(2)?,
        scheduled_for: row.get(3)?,
        sent_at: row.get(4)?,
        status: row.get(5)?,
    })
}

fn clean_optional(value: Option<&str>) -> Option<String> {
    value
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
}

fn sync_scheduled_alert(conn: &Connection, plan: &Plan) -> Result<(), String> {
    conn.execute(
        "UPDATE alert_history SET status = 'canceled' WHERE plan_id = ?1 AND status = 'scheduled'",
        params![plan.id],
    )
    .map_err(|e| format!("Failed to clear previous reminders: {e}"))?;

    if plan.reminder_enabled && plan.status != PlanStatus::Canceled {
        let scheduled_date = shift_iso_date(&plan.next_charge_date, -(plan.reminder_offset_days as i64))?;
        let scheduled_for = format!("{scheduled_date}T09:00:00");
        let alert_id = generate_id("alert");
        conn.execute(
            "INSERT INTO alert_history (id, plan_id, plan_name, scheduled_for, sent_at, status)
             VALUES (?1, ?2, ?3, ?4, NULL, 'scheduled')",
            params![alert_id, plan.id, plan.name, scheduled_for],
        )
        .map_err(|e| format!("Failed to save reminder record: {e}"))?;
    }

    Ok(())
}

pub fn list_plans(conn: &Connection) -> Result<Vec<Plan>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, name, price_cents, currency, billing_cycle, status, next_charge_date,
                    reminder_offset_days, reminder_enabled, cancel_url, logo_data, notes,
                    created_at, updated_at
             FROM plans
             ORDER BY
               CASE status
                 WHEN 'trial' THEN 0
                 WHEN 'active' THEN 1
                 ELSE 2
               END,
               next_charge_date ASC,
               name COLLATE NOCASE ASC",
        )
        .map_err(|e| format!("Failed to load plans: {e}"))?;

    let rows = stmt
        .query_map([], map_plan_row)
        .map_err(|e| format!("Failed to read plans: {e}"))?;

    let mut plans = Vec::new();
    for row in rows {
        plans.push(row.map_err(|e| format!("Failed to parse plan row: {e}"))?);
    }
    Ok(plans)
}

pub fn get_plan_by_id(conn: &Connection, id: &str) -> Result<Option<Plan>, String> {
    conn.query_row(
        "SELECT id, name, price_cents, currency, billing_cycle, status, next_charge_date,
                reminder_offset_days, reminder_enabled, cancel_url, logo_data, notes,
                created_at, updated_at
         FROM plans WHERE id = ?1",
        params![id],
        map_plan_row,
    )
    .optional()
    .map_err(|e| format!("Failed to load plan: {e}"))
}

pub fn upsert_plan(conn: &Connection, input: UpsertPlanInput) -> Result<Plan, String> {
    let cancel_url = clean_optional(input.cancel_url.as_deref());
    let logo_data = clean_optional(input.logo_data.as_deref());
    let name = input.name.trim().to_string();
    let notes = input.notes.trim().to_string();

    validate_plan_fields(
        &name,
        input.price_cents,
        &input.next_charge_date,
        input.reminder_offset_days,
        cancel_url.as_deref(),
        logo_data.as_deref(),
        &notes,
    )?;

    let now = now_iso_utc();
    let id = clean_optional(input.id.as_deref()).unwrap_or_else(|| generate_id("plan"));
    let existing = get_plan_by_id(conn, &id)?;
    let created_at = existing
        .as_ref()
        .map(|p| p.created_at.clone())
        .unwrap_or_else(|| now.clone());

    let reminder_enabled = if input.status == PlanStatus::Canceled {
        false
    } else {
        input.reminder_enabled
    };

    let plan = Plan {
        id: id.clone(),
        name,
        price_cents: input.price_cents,
        currency: input.currency,
        billing_cycle: input.billing_cycle,
        status: input.status,
        next_charge_date: input.next_charge_date.trim().to_string(),
        reminder_offset_days: input.reminder_offset_days,
        reminder_enabled,
        cancel_url,
        logo_data,
        notes,
        created_at,
        updated_at: now,
    };

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start save transaction: {e}"))?;

    tx.execute(
        "INSERT INTO plans (
            id, name, price_cents, currency, billing_cycle, status, next_charge_date,
            reminder_offset_days, reminder_enabled, cancel_url, logo_data, notes,
            created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
        ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            price_cents = excluded.price_cents,
            currency = excluded.currency,
            billing_cycle = excluded.billing_cycle,
            status = excluded.status,
            next_charge_date = excluded.next_charge_date,
            reminder_offset_days = excluded.reminder_offset_days,
            reminder_enabled = excluded.reminder_enabled,
            cancel_url = excluded.cancel_url,
            logo_data = excluded.logo_data,
            notes = excluded.notes,
            updated_at = excluded.updated_at",
        params![
            plan.id,
            plan.name,
            plan.price_cents,
            plan.currency.as_str(),
            plan.billing_cycle.as_str(),
            plan.status.as_str(),
            plan.next_charge_date,
            plan.reminder_offset_days,
            if plan.reminder_enabled { 1 } else { 0 },
            plan.cancel_url,
            plan.logo_data,
            plan.notes,
            plan.created_at,
            plan.updated_at,
        ],
    )
    .map_err(|e| format!("Failed to save plan: {e}"))?;

    sync_scheduled_alert(&tx, &plan)?;
    tx.commit()
        .map_err(|e| format!("Failed to finish saving plan: {e}"))?;

    Ok(plan)
}

pub fn mark_plan_canceled(conn: &Connection, id: &str) -> Result<Plan, String> {
    let mut plan = get_plan_by_id(conn, id)?.ok_or_else(|| "Plan not found.".to_string())?;
    plan.status = PlanStatus::Canceled;
    plan.reminder_enabled = false;
    plan.updated_at = now_iso_utc();

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start cancel transaction: {e}"))?;

    tx.execute(
        "UPDATE plans SET status = 'canceled', reminder_enabled = 0, updated_at = ?2 WHERE id = ?1",
        params![plan.id, plan.updated_at],
    )
    .map_err(|e| format!("Failed to mark plan canceled: {e}"))?;

    tx.execute(
        "UPDATE alert_history SET status = 'canceled' WHERE plan_id = ?1 AND status = 'scheduled'",
        params![plan.id],
    )
    .map_err(|e| format!("Failed to cancel scheduled reminders: {e}"))?;

    tx.commit()
        .map_err(|e| format!("Failed to finish updating plan: {e}"))?;

    Ok(plan)
}

pub fn advance_plan_cycle(conn: &Connection, id: &str) -> Result<Plan, String> {
    let mut plan = get_plan_by_id(conn, id)?.ok_or_else(|| "Plan not found.".to_string())?;
    if plan.status == PlanStatus::Canceled {
        return Err("Resume this plan before advancing its renewal date.".to_string());
    }

    let stepped = advance_date_by_cycle(&plan.next_charge_date, &plan.billing_cycle)?;
    let next_date = advance_date_to_upcoming(&stepped, &plan.billing_cycle, today_utc_date())?;
    plan.next_charge_date = next_date;
    plan.updated_at = now_iso_utc();

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start renewal transaction: {e}"))?;

    tx.execute(
        "UPDATE plans SET next_charge_date = ?2, updated_at = ?3 WHERE id = ?1",
        params![plan.id, plan.next_charge_date, plan.updated_at],
    )
    .map_err(|e| format!("Failed to advance renewal date: {e}"))?;

    sync_scheduled_alert(&tx, &plan)?;
    tx.commit()
        .map_err(|e| format!("Failed to finish advancing renewal date: {e}"))?;

    Ok(plan)
}

pub fn resume_plan(conn: &Connection, id: &str) -> Result<Plan, String> {
    let mut plan = get_plan_by_id(conn, id)?.ok_or_else(|| "Plan not found.".to_string())?;
    plan.status = PlanStatus::Active;
    plan.reminder_enabled = true;
    plan.next_charge_date =
        advance_date_to_upcoming(&plan.next_charge_date, &plan.billing_cycle, today_utc_date())?;
    plan.updated_at = now_iso_utc();

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start resume transaction: {e}"))?;

    tx.execute(
        "UPDATE plans SET status = 'active', reminder_enabled = 1, next_charge_date = ?2, updated_at = ?3 WHERE id = ?1",
        params![plan.id, plan.next_charge_date, plan.updated_at],
    )
    .map_err(|e| format!("Failed to resume plan: {e}"))?;

    sync_scheduled_alert(&tx, &plan)?;
    tx.commit()
        .map_err(|e| format!("Failed to finish resuming plan: {e}"))?;

    Ok(plan)
}

pub fn delete_plan(conn: &Connection, id: &str) -> Result<(), String> {
    let rows = conn
        .execute("DELETE FROM plans WHERE id = ?1", params![id])
        .map_err(|e| format!("Failed to delete plan: {e}"))?;
    if rows == 0 {
        return Err("Plan not found.".to_string());
    }
    Ok(())
}

pub fn get_settings(conn: &Connection) -> Result<AppSettings, String> {
    let row = conn
        .query_row(
            "SELECT currency, theme, default_reminder_offset_days, reminders_enabled,
                    watch_ending_trials, onboarding_completed
             FROM app_settings WHERE id = 1",
            [],
            |r| {
                let currency: String = r.get(0)?;
                let theme: String = r.get(1)?;
                let reminders_enabled: i64 = r.get(3)?;
                let watch_ending_trials: i64 = r.get(4)?;
                let onboarding_completed: i64 = r.get(5)?;
                Ok(AppSettings {
                    currency: Currency::from_db(&currency),
                    theme: ThemeMode::from_db(&theme),
                    default_reminder_offset_days: r.get(2)?,
                    reminders_enabled: reminders_enabled != 0,
                    watch_ending_trials: watch_ending_trials != 0,
                    onboarding_completed: onboarding_completed != 0,
                })
            },
        )
        .optional()
        .map_err(|e| format!("Failed to read settings: {e}"))?;

    Ok(row.unwrap_or_default())
}

pub fn update_settings(conn: &Connection, settings: AppSettings) -> Result<AppSettings, String> {
    if !(0..=365).contains(&settings.default_reminder_offset_days) {
        return Err("Default reminder timing must be between 0 and 365 days.".to_string());
    }

    conn.execute(
        "INSERT INTO app_settings (
            id, currency, theme, default_reminder_offset_days, reminders_enabled,
            watch_ending_trials, onboarding_completed
        ) VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT(id) DO UPDATE SET
            currency = excluded.currency,
            theme = excluded.theme,
            default_reminder_offset_days = excluded.default_reminder_offset_days,
            reminders_enabled = excluded.reminders_enabled,
            watch_ending_trials = excluded.watch_ending_trials,
            onboarding_completed = excluded.onboarding_completed",
        params![
            settings.currency.as_str(),
            settings.theme.as_str(),
            settings.default_reminder_offset_days,
            if settings.reminders_enabled { 1 } else { 0 },
            if settings.watch_ending_trials { 1 } else { 0 },
            if settings.onboarding_completed { 1 } else { 0 },
        ],
    )
    .map_err(|e| format!("Failed to save settings: {e}"))?;

    Ok(settings)
}

pub fn list_alert_history(conn: &Connection) -> Result<Vec<AlertHistoryEntry>, String> {
    let mut stmt = conn
        .prepare(
            "SELECT id, plan_id, plan_name, scheduled_for, sent_at, status
             FROM alert_history
             ORDER BY
               CASE status
                 WHEN 'scheduled' THEN 0
                 WHEN 'sent' THEN 1
                 ELSE 2
               END,
               scheduled_for ASC
             LIMIT 200",
        )
        .map_err(|e| format!("Failed to load alerts: {e}"))?;

    let rows = stmt
        .query_map([], map_alert_row)
        .map_err(|e| format!("Failed to read alerts: {e}"))?;

    let mut entries = Vec::new();
    for row in rows {
        entries.push(row.map_err(|e| format!("Failed to parse alert row: {e}"))?);
    }
    Ok(entries)
}

pub fn dismiss_alert(conn: &Connection, id: &str) -> Result<(), String> {
    let rows = conn
        .execute(
            "UPDATE alert_history SET status = 'dismissed' WHERE id = ?1",
            params![id],
        )
        .map_err(|e| format!("Failed to dismiss alert: {e}"))?;
    if rows == 0 {
        return Err("Alert not found.".to_string());
    }
    Ok(())
}

pub fn clear_alert_history(conn: &Connection) -> Result<usize, String> {
    conn.execute(
        "DELETE FROM alert_history WHERE status IN ('sent', 'canceled', 'dismissed')",
        [],
    )
    .map_err(|e| format!("Failed to clear alert history: {e}"))
}

pub fn export_backup(conn: &Connection) -> Result<BackupPayload, String> {
    let settings = get_settings(conn)?;
    let plans = list_plans(conn)?;
    let alert_history = list_alert_history(conn)?;
    Ok(BackupPayload {
        schema_version: CURRENT_SCHEMA_VERSION,
        exported_at: now_iso_utc(),
        settings,
        plans,
        alert_history,
    })
}

pub fn import_backup_json(conn: &Connection, raw_json: &str) -> Result<(), String> {
    if raw_json.len() > MAX_BACKUP_JSON_BYTES {
        return Err("Backup file is too large to restore.".to_string());
    }
    let payload: BackupPayload = serde_json::from_str(raw_json)
        .map_err(|_| "That file does not look like a valid SubRadar backup.".to_string())?;
    import_backup(conn, payload)
}

pub fn import_backup(conn: &Connection, payload: BackupPayload) -> Result<(), String> {
    if payload.schema_version == 0 || payload.schema_version > CURRENT_SCHEMA_VERSION {
        return Err("This backup was created with an unsupported version of SubRadar.".to_string());
    }
    if payload.plans.len() > MAX_BACKUP_PLANS {
        return Err("Backup contains too many plans to restore.".to_string());
    }
    if payload.alert_history.len() > MAX_BACKUP_ALERTS {
        return Err("Backup contains too many alert records to restore.".to_string());
    }
    if !(0..=365).contains(&payload.settings.default_reminder_offset_days) {
        return Err("Backup contains an invalid default reminder timing.".to_string());
    }

    for plan in &payload.plans {
        if plan.id.trim().is_empty() {
            return Err("Backup contains a plan without an ID.".to_string());
        }
        validate_plan_fields(
            &plan.name,
            plan.price_cents,
            &plan.next_charge_date,
            plan.reminder_offset_days,
            plan.cancel_url.as_deref(),
            plan.logo_data.as_deref(),
            &plan.notes,
        )?;
    }

    for alert in &payload.alert_history {
        let valid_status = matches!(
            alert.status.as_str(),
            "scheduled" | "sent" | "canceled" | "dismissed"
        );
        if !valid_status {
            return Err("Backup contains an invalid alert status.".to_string());
        }
    }

    let tx = conn
        .unchecked_transaction()
        .map_err(|e| format!("Failed to start restore transaction: {e}"))?;

    tx.execute("DELETE FROM alert_history", [])
        .map_err(|e| format!("Failed to clear old alerts: {e}"))?;
    tx.execute("DELETE FROM plans", [])
        .map_err(|e| format!("Failed to clear old plans: {e}"))?;

    tx.execute(
        "INSERT INTO app_settings (
            id, currency, theme, default_reminder_offset_days, reminders_enabled,
            watch_ending_trials, onboarding_completed
        ) VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT(id) DO UPDATE SET
            currency = excluded.currency,
            theme = excluded.theme,
            default_reminder_offset_days = excluded.default_reminder_offset_days,
            reminders_enabled = excluded.reminders_enabled,
            watch_ending_trials = excluded.watch_ending_trials,
            onboarding_completed = excluded.onboarding_completed",
        params![
            payload.settings.currency.as_str(),
            payload.settings.theme.as_str(),
            payload.settings.default_reminder_offset_days,
            if payload.settings.reminders_enabled { 1 } else { 0 },
            if payload.settings.watch_ending_trials { 1 } else { 0 },
            if payload.settings.onboarding_completed { 1 } else { 0 },
        ],
    )
    .map_err(|e| format!("Failed to restore settings: {e}"))?;

    for plan in &payload.plans {
        tx.execute(
            "INSERT INTO plans (
                id, name, price_cents, currency, billing_cycle, status, next_charge_date,
                reminder_offset_days, reminder_enabled, cancel_url, logo_data, notes,
                created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)",
            params![
                plan.id.trim(),
                plan.name.trim(),
                plan.price_cents,
                plan.currency.as_str(),
                plan.billing_cycle.as_str(),
                plan.status.as_str(),
                plan.next_charge_date.trim(),
                plan.reminder_offset_days,
                if plan.reminder_enabled { 1 } else { 0 },
                clean_optional(plan.cancel_url.as_deref()),
                clean_optional(plan.logo_data.as_deref()),
                plan.notes.trim(),
                plan.created_at,
                plan.updated_at,
            ],
        )
        .map_err(|e| format!("Failed to restore plan: {e}"))?;
    }

    for alert in &payload.alert_history {
        let plan_exists: bool = tx
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM plans WHERE id = ?1)",
                params![alert.plan_id],
                |r| r.get(0),
            )
            .unwrap_or(false);
        if !plan_exists {
            continue;
        }
        tx.execute(
            "INSERT OR REPLACE INTO alert_history (id, plan_id, plan_name, scheduled_for, sent_at, status)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                alert.id,
                alert.plan_id,
                alert.plan_name,
                alert.scheduled_for,
                alert.sent_at,
                alert.status,
            ],
        )
        .map_err(|e| format!("Failed to restore alert history: {e}"))?;
    }

    tx.commit()
        .map_err(|e| format!("Failed to finish restoring backup: {e}"))?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_input(name: &str, status: PlanStatus) -> UpsertPlanInput {
        UpsertPlanInput {
            id: None,
            name: name.to_string(),
            price_cents: 1099,
            currency: Currency::Usd,
            billing_cycle: BillingCycle::Monthly,
            status,
            next_charge_date: "2026-12-24".to_string(),
            reminder_offset_days: 2,
            reminder_enabled: true,
            cancel_url: Some("https://example.com/cancel".to_string()),
            logo_data: None,
            notes: "Test note".to_string(),
        }
    }

    #[test]
    fn migrations_create_core_tables_idempotently() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        run_migrations(&conn).expect("first migration run");
        run_migrations(&conn).expect("idempotent second migration run");

        let version: u32 = conn
            .query_row("SELECT MAX(version) FROM schema_migrations", [], |r| r.get(0))
            .expect("schema version");
        assert_eq!(version, CURRENT_SCHEMA_VERSION);
    }

    #[test]
    fn crud_and_backup_round_trip() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        run_migrations(&conn).expect("migrations");

        let created = upsert_plan(&conn, sample_input("Spotify", PlanStatus::Active)).unwrap();
        let trial = upsert_plan(&conn, sample_input("Music App", PlanStatus::Trial)).unwrap();

        let plans = list_plans(&conn).unwrap();
        assert_eq!(plans.len(), 2);
        assert_eq!(plans[0].status, PlanStatus::Trial); // Trials sorted first

        let alerts = list_alert_history(&conn).unwrap();
        assert_eq!(alerts.len(), 2);
        assert_eq!(alerts[0].scheduled_for, "2026-12-22T09:00:00");

        let canceled = mark_plan_canceled(&conn, &trial.id).unwrap();
        assert_eq!(canceled.status, PlanStatus::Canceled);
        assert!(!canceled.reminder_enabled);

        let backup = export_backup(&conn).unwrap();
        assert_eq!(backup.plans.len(), 2);

        delete_plan(&conn, &created.id).unwrap();
        assert_eq!(list_plans(&conn).unwrap().len(), 1);

        import_backup(&conn, backup).unwrap();
        assert_eq!(list_plans(&conn).unwrap().len(), 2);

        let updated_settings = AppSettings {
            currency: Currency::Myr,
            theme: ThemeMode::Dark,
            default_reminder_offset_days: 3,
            reminders_enabled: true,
            watch_ending_trials: false,
            onboarding_completed: true,
        };
        update_settings(&conn, updated_settings.clone()).unwrap();
        assert_eq!(get_settings(&conn).unwrap(), updated_settings);
    }

    #[test]
    fn upsert_updates_existing_plan_and_dismisses_alert_history() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        run_migrations(&conn).expect("migrations");

        let created = upsert_plan(&conn, sample_input("ChatGPT", PlanStatus::Active)).unwrap();
        let initial_alerts = list_alert_history(&conn).unwrap();
        assert_eq!(initial_alerts.len(), 1);
        assert_eq!(initial_alerts[0].status, "scheduled");

        // Update price and reminder offset
        let updated = upsert_plan(
            &conn,
            UpsertPlanInput {
                id: Some(created.id.clone()),
                price_cents: 2000,
                reminder_offset_days: 5,
                currency: Currency::Eur,
                ..sample_input("ChatGPT Plus", PlanStatus::Active)
            },
        )
        .unwrap();

        assert_eq!(updated.id, created.id);
        assert_eq!(updated.name, "ChatGPT Plus");
        assert_eq!(updated.price_cents, 2000);
        assert_eq!(updated.currency, Currency::Eur);

        // Previous scheduled alert is marked canceled, new one is scheduled for 5 days before
        let alerts = list_alert_history(&conn).unwrap();
        assert_eq!(alerts.len(), 2);
        let active_alert = alerts.iter().find(|a| a.status == "scheduled").unwrap();
        assert_eq!(active_alert.scheduled_for, "2026-12-19T09:00:00");

        dismiss_alert(&conn, &active_alert.id).unwrap();
        let after_dismiss = list_alert_history(&conn).unwrap();
        assert!(after_dismiss.iter().any(|a| a.id == active_alert.id && a.status == "dismissed"));
        let cleared = clear_alert_history(&conn).unwrap();
        assert_eq!(cleared, 2);
        assert!(list_alert_history(&conn).unwrap().is_empty());
        assert!(dismiss_alert(&conn, "missing-alert").is_err());
        assert!(delete_plan(&conn, "missing-plan").is_err());
    }

    #[test]
    fn import_backup_rejects_corrupt_payloads_without_wiping_existing_data() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        run_migrations(&conn).expect("migrations");

        let saved = upsert_plan(&conn, sample_input("Spotify", PlanStatus::Active)).unwrap();
        let valid_backup = export_backup(&conn).unwrap();

        // 1. Unsupported schema version
        let mut bad_version = valid_backup.clone();
        bad_version.schema_version = CURRENT_SCHEMA_VERSION + 1;
        assert!(import_backup(&conn, bad_version).is_err());

        // 2. Non-https cancel URL inside backup
        let mut bad_url = valid_backup.clone();
        bad_url.plans[0].cancel_url = Some("http://insecure.example/cancel".to_string());
        assert!(import_backup(&conn, bad_url).is_err());

        // 3. Negative price
        let mut bad_price = valid_backup.clone();
        bad_price.plans[0].price_cents = -50;
        assert!(import_backup(&conn, bad_price).is_err());

        // 4. Invalid alert status
        let mut bad_alert = valid_backup.clone();
        bad_alert.alert_history[0].status = "corrupted_status".to_string();
        assert!(import_backup(&conn, bad_alert).is_err());

        // Existing plan must still be untouched after every failed import attempt
        let remaining = list_plans(&conn).unwrap();
        assert_eq!(remaining.len(), 1);
        assert_eq!(remaining[0].id, saved.id);
    }

    #[test]
    fn migration_v1_upgrades_cleanly_to_v3_preserving_plans() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch(
            "CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')));
             CREATE TABLE plans (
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
             CREATE TABLE app_settings (
                 id INTEGER PRIMARY KEY CHECK (id = 1),
                 currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'MYR')),
                 theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
                 default_reminder_offset_days INTEGER NOT NULL DEFAULT 2 CHECK (default_reminder_offset_days >= 0),
                 reminders_enabled INTEGER NOT NULL DEFAULT 1 CHECK (reminders_enabled IN (0, 1)),
                 watch_ending_trials INTEGER NOT NULL DEFAULT 1 CHECK (watch_ending_trials IN (0, 1)),
                 onboarding_completed INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_completed IN (0, 1))
             );
             CREATE TABLE alert_history (
                 id TEXT PRIMARY KEY,
                 plan_id TEXT NOT NULL,
                 plan_name TEXT NOT NULL,
                 scheduled_for TEXT NOT NULL,
                 sent_at TEXT,
                 status TEXT NOT NULL CHECK (status IN ('scheduled', 'sent', 'canceled')),
                 FOREIGN KEY (plan_id) REFERENCES plans (id) ON DELETE CASCADE
             );
             INSERT INTO schema_migrations (version) VALUES (1);
             INSERT INTO app_settings (id, currency) VALUES (1, 'MYR');
             INSERT INTO plans (id, name, price_cents, currency, billing_cycle, status, next_charge_date)
             VALUES ('legacy-1', 'Spotify', 1590, 'MYR', 'monthly', 'active', '2026-12-25');",
        )
        .unwrap();

        run_migrations(&conn).expect("upgrade v1 -> v3");

        let plans = list_plans(&conn).unwrap();
        assert_eq!(plans.len(), 1);
        assert_eq!(plans[0].name, "Spotify");
        assert_eq!(plans[0].currency, Currency::Myr);

        // Now new currencies like JPY and new themes like forest must work cleanly
        upsert_plan(
            &conn,
            UpsertPlanInput {
                currency: Currency::Jpy,
                price_cents: 98000,
                ..sample_input("Tokyo Cloud", PlanStatus::Active)
            },
        )
        .unwrap();
        assert_eq!(list_plans(&conn).unwrap().len(), 2);

        let forest_settings = AppSettings {
            theme: ThemeMode::Forest,
            ..get_settings(&conn).unwrap()
        };
        update_settings(&conn, forest_settings.clone()).unwrap();
        assert_eq!(get_settings(&conn).unwrap().theme, ThemeMode::Forest);
    }

    #[test]
    fn advance_plan_cycle_and_resume_plan_update_dates_and_alerts() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        run_migrations(&conn).expect("migrations");

        // Future monthly plan on Jan 31 -> Feb 28
        let created = upsert_plan(
            &conn,
            UpsertPlanInput {
                next_charge_date: "2030-01-31".to_string(),
                ..sample_input("Spotify", PlanStatus::Active)
            },
        )
        .unwrap();

        let advanced = advance_plan_cycle(&conn, &created.id).unwrap();
        assert_eq!(advanced.next_charge_date, "2030-02-28");
        let alerts = list_alert_history(&conn).unwrap();
        assert!(alerts
            .iter()
            .any(|a| a.status == "scheduled" && a.scheduled_for == "2030-02-26T09:00:00"));

        // Cancel plan -> cannot advance until resumed
        let canceled = mark_plan_canceled(&conn, &created.id).unwrap();
        assert_eq!(canceled.status, PlanStatus::Canceled);
        assert!(advance_plan_cycle(&conn, &created.id).is_err());

        // Put an old past date on a canceled plan, then resume -> moves to upcoming and re-enables reminders
        let old_canceled = upsert_plan(
            &conn,
            UpsertPlanInput {
                next_charge_date: "2020-01-15".to_string(),
                reminder_enabled: false,
                ..sample_input("Netflix", PlanStatus::Canceled)
            },
        )
        .unwrap();
        let resumed = resume_plan(&conn, &old_canceled.id).unwrap();
        assert_eq!(resumed.status, PlanStatus::Active);
        assert!(resumed.reminder_enabled);
        let (ty, tm, td) = today_utc_date();
        let today_iso = crate::models::format_iso_date(ty, tm, td);
        assert!(resumed.next_charge_date >= today_iso);
    }

    #[test]
    fn import_backup_json_rejects_oversized_and_rolls_back_atomically_on_duplicate_id() {
        let conn = Connection::open_in_memory().expect("in-memory db");
        conn.execute_batch("PRAGMA foreign_keys = ON;").unwrap();
        run_migrations(&conn).expect("migrations");

        let original = upsert_plan(&conn, sample_input("Spotify", PlanStatus::Active)).unwrap();

        // 1. Oversized backup JSON (> 5 MB) is rejected before parsing
        let oversized = " ".repeat(MAX_BACKUP_JSON_BYTES + 1);
        assert!(import_backup_json(&conn, &oversized).is_err());
        assert_eq!(list_plans(&conn).unwrap().len(), 1);

        // 2. Duplicate plan ID inside backup triggers mid-transaction SQL failure -> full rollback
        let mut corrupt = export_backup(&conn).unwrap();
        let mut dup = corrupt.plans[0].clone();
        dup.name = "Duplicate Conflict".to_string();
        corrupt.plans.push(dup);
        assert!(import_backup(&conn, corrupt).is_err());

        // Existing plan must be completely preserved by atomic rollback
        let remaining = list_plans(&conn).unwrap();
        assert_eq!(remaining.len(), 1);
        assert_eq!(remaining[0].id, original.id);
        assert_eq!(remaining[0].name, "Spotify");
    }
}
