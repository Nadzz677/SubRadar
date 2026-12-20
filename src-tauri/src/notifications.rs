use crate::models::Plan;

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

/// Builds a reminder request stub using the plan's custom offset days.
/// Native scheduling via `tauri-plugin-notification` will be wired in a later phase.
#[allow(dead_code)]
pub fn build_reminder_request(plan: &Plan) -> Option<ReminderRequest> {
    if !plan.reminder_enabled {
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
    use crate::models::{BillingCycle, Currency, PlanStatus};

    #[test]
    fn skips_reminder_when_disabled() {
        let plan = Plan {
            id: "p1".to_string(),
            name: "Music App".to_string(),
            price_cents: 1099,
            currency: Currency::Usd,
            billing_cycle: BillingCycle::Monthly,
            status: PlanStatus::Trial,
            next_charge_date: "2026-12-24".to_string(),
            reminder_offset_days: 2,
            reminder_enabled: false,
            cancel_url: None,
            logo_data: None,
            notes: String::new(),
            created_at: String::new(),
            updated_at: String::new(),
        };
        assert!(build_reminder_request(&plan).is_none());
    }
}
