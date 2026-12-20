use crate::models::{days_from_civil, parse_iso_date, shift_iso_date, Plan, PlanStatus};

/// Android notification channel identifier for SubRadar reminders.
#[allow(dead_code)]
pub const REMINDERS_CHANNEL_ID: &str = "subradar_reminders";
#[allow(dead_code)]
pub const REMINDERS_CHANNEL_NAME: &str = "Plan & Trial Reminders";

/// Describes a reminder scheduled on device for a specific plan.
#[allow(dead_code)]
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReminderRequest {
    pub plan_id: String,
    pub title: String,
    pub body: String,
    pub channel_id: &'static str,
    pub offset_days: i32,
}

/// Computes the ISO reminder date (`YYYY-MM-DD`) for a charge date and offset.
/// Returns `None` when the computed reminder date falls before `today` (never schedules in the past).
#[allow(dead_code)]
pub fn compute_reminder_date(
    next_charge_date: &str,
    offset_days: i32,
    today: &str,
) -> Result<Option<String>, String> {
    let clamped_offset = offset_days.max(0) as i64;
    let trigger = shift_iso_date(next_charge_date, -clamped_offset)?;

    let (ty, tm, td) = parse_iso_date(&trigger)?;
    let (cy, cm, cd) = parse_iso_date(today)?;
    if days_from_civil(ty, tm, td) < days_from_civil(cy, cm, cd) {
        return Ok(None);
    }

    Ok(Some(trigger))
}

/// Builds a reminder request stub using the plan's custom offset days.
/// Native scheduling via `@tauri-apps/plugin-notification` handles delivery on mobile.
#[allow(dead_code)]
pub fn build_reminder_request(plan: &Plan) -> Option<ReminderRequest> {
    if !plan.reminder_enabled || plan.status == PlanStatus::Canceled {
        return None;
    }

    Some(ReminderRequest {
        plan_id: plan.id.clone(),
        title: format!("{} reminder", plan.name),
        body: format!(
            "Scheduled {} day(s) before {}.",
            plan.reminder_offset_days, plan.next_charge_date
        ),
        channel_id: REMINDERS_CHANNEL_ID,
        offset_days: plan.reminder_offset_days.max(0),
    })
}

/// Stub for scheduling or updating local reminders for a plan.
#[allow(dead_code)]
pub fn schedule_plan_reminder(_plan: &Plan) -> Result<(), String> {
    Ok(())
}

/// Stub for canceling any pending local reminders for a plan.
pub fn cancel_plan_reminder(_plan_id: &str) -> Result<(), String> {
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{BillingCycle, Currency};

    fn sample_plan(status: PlanStatus, reminder_enabled: bool, offset_days: i32) -> Plan {
        Plan {
            id: "p1".to_string(),
            name: "Music App".to_string(),
            price_cents: 1099,
            currency: Currency::Usd,
            billing_cycle: BillingCycle::Monthly,
            status,
            next_charge_date: "2026-12-24".to_string(),
            reminder_offset_days: offset_days,
            reminder_enabled,
            cancel_url: None,
            logo_data: None,
            notes: String::new(),
            created_at: String::new(),
            updated_at: String::new(),
        }
    }

    #[test]
    fn skips_reminder_when_disabled_or_canceled() {
        assert!(build_reminder_request(&sample_plan(PlanStatus::Trial, false, 2)).is_none());
        assert!(build_reminder_request(&sample_plan(PlanStatus::Canceled, true, 2)).is_none());
        let req = build_reminder_request(&sample_plan(PlanStatus::Trial, true, 14)).unwrap();
        assert_eq!(req.offset_days, 14);
        assert_eq!(req.channel_id, REMINDERS_CHANNEL_ID);
    }

    #[test]
    fn computes_custom_offsets_including_same_day_and_14_days() {
        assert_eq!(
            compute_reminder_date("2026-12-24", 0, "2026-12-20").unwrap(),
            Some("2026-12-24".to_string())
        );
        assert_eq!(
            compute_reminder_date("2026-12-24", 1, "2026-12-20").unwrap(),
            Some("2026-12-23".to_string())
        );
        assert_eq!(
            compute_reminder_date("2026-12-24", 2, "2026-12-20").unwrap(),
            Some("2026-12-22".to_string())
        );
        assert_eq!(
            compute_reminder_date("2026-12-24", 3, "2026-12-20").unwrap(),
            Some("2026-12-21".to_string())
        );
        assert_eq!(
            compute_reminder_date("2026-12-27", 7, "2026-12-20").unwrap(),
            Some("2026-12-20".to_string())
        );
        assert_eq!(
            compute_reminder_date("2027-01-10", 14, "2026-12-20").unwrap(),
            Some("2026-12-27".to_string())
        );
    }

    #[test]
    fn handles_month_end_leap_year_and_year_end_rollovers() {
        // Non-leap year: March 1 - 1 day = Feb 28
        assert_eq!(
            compute_reminder_date("2026-03-01", 1, "2026-02-01").unwrap(),
            Some("2026-02-28".to_string())
        );
        // Leap year: March 1 - 1 day = Feb 29
        assert_eq!(
            compute_reminder_date("2024-03-01", 1, "2024-02-01").unwrap(),
            Some("2024-02-29".to_string())
        );
        // Feb 1 - 1 day = Jan 31
        assert_eq!(
            compute_reminder_date("2026-02-01", 1, "2026-01-15").unwrap(),
            Some("2026-01-31".to_string())
        );
        // Year-end rollover: Jan 1 - 1 day = Dec 31 of prior year
        assert_eq!(
            compute_reminder_date("2027-01-01", 1, "2026-12-20").unwrap(),
            Some("2026-12-31".to_string())
        );
    }

    #[test]
    fn never_schedules_past_due_reminder_dates() {
        assert_eq!(
            compute_reminder_date("2026-12-21", 3, "2026-12-20").unwrap(),
            None
        );
        assert_eq!(
            compute_reminder_date("2026-12-19", 0, "2026-12-20").unwrap(),
            None
        );
    }
}
