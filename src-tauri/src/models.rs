use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "UPPERCASE")]
pub enum Currency {
    Usd,
    Myr,
}

impl Currency {
    #[allow(dead_code)]
    pub fn as_str(&self) -> &'static str {
        match self {
            Currency::Usd => "USD",
            Currency::Myr => "MYR",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BillingCycle {
    Monthly,
    Yearly,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum PlanStatus {
    Trial,
    Active,
    Canceled,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ThemeMode {
    Light,
    Dark,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub id: String,
    pub name: String,
    /// Money stored as integer cents (e.g., 1099 = $10.99). Zero floating-point math.
    pub price_cents: i64,
    pub currency: Currency,
    pub billing_cycle: BillingCycle,
    pub status: PlanStatus,
    /// ISO date formatted as YYYY-MM-DD.
    pub next_charge_date: String,
    /// Flexible custom reminder offset in days before next_charge_date (e.g., 0, 1, 2, 3, 7).
    pub reminder_offset_days: i32,
    pub reminder_enabled: bool,
    /// Optional https:// URL to the service's cancel page.
    pub cancel_url: Option<String>,
    /// Optional local image data URL or bundled asset path.
    pub logo_data: Option<String>,
    pub notes: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertPlanInput {
    pub id: Option<String>,
    pub name: String,
    pub price_cents: i64,
    pub currency: Currency,
    pub billing_cycle: BillingCycle,
    pub status: PlanStatus,
    pub next_charge_date: String,
    pub reminder_offset_days: i32,
    pub reminder_enabled: bool,
    pub cancel_url: Option<String>,
    pub logo_data: Option<String>,
    #[serde(default)]
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub currency: Currency,
    pub theme: ThemeMode,
    pub default_reminder_offset_days: i32,
    pub reminders_enabled: bool,
    pub watch_ending_trials: bool,
    pub onboarding_completed: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            currency: Currency::Usd,
            theme: ThemeMode::Light,
            default_reminder_offset_days: 2,
            reminders_enabled: true,
            watch_ending_trials: true,
            onboarding_completed: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct AlertHistoryEntry {
    pub id: String,
    pub plan_id: String,
    pub plan_name: String,
    pub scheduled_for: String,
    pub sent_at: Option<String>,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ParsedReceiptDraft {
    pub name: Option<String>,
    pub price_cents: Option<i64>,
    pub currency: Option<Currency>,
    pub billing_cycle: Option<BillingCycle>,
    pub next_charge_date: Option<String>,
    pub status: Option<PlanStatus>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BackupPayload {
    pub schema_version: u32,
    pub exported_at: String,
    pub settings: AppSettings,
    pub plans: Vec<Plan>,
    pub alert_history: Vec<AlertHistoryEntry>,
}

/// Validates that an optional external URL strictly uses the https:// scheme.
pub fn validate_https_url(url: &str) -> Result<(), String> {
    let trimmed = url.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    if trimmed.len() > 2048 {
        return Err("Cancel link is too long.".to_string());
    }
    if !trimmed.starts_with("https://") {
        return Err("Cancel link must start with https://.".to_string());
    }
    if trimmed.contains(char::is_whitespace) {
        return Err("Cancel link cannot contain spaces.".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_https_urls_only() {
        assert!(validate_https_url("https://example.com/cancel").is_ok());
        assert!(validate_https_url("").is_ok());
        assert!(validate_https_url("http://example.com/cancel").is_err());
        assert!(validate_https_url("javascript:alert(1)").is_err());
        assert!(validate_https_url("https://example.com/bad path").is_err());
    }
}
