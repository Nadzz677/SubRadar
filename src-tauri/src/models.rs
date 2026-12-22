use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

static ID_COUNTER: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "UPPERCASE")]
pub enum Currency {
    Usd,
    Myr,
    Eur,
    Gbp,
    Sgd,
    Aud,
    Cad,
    Jpy,
    Krw,
    Inr,
    Idr,
    Php,
    Thb,
}

impl Currency {
    pub fn as_str(&self) -> &'static str {
        match self {
            Currency::Usd => "USD",
            Currency::Myr => "MYR",
            Currency::Eur => "EUR",
            Currency::Gbp => "GBP",
            Currency::Sgd => "SGD",
            Currency::Aud => "AUD",
            Currency::Cad => "CAD",
            Currency::Jpy => "JPY",
            Currency::Krw => "KRW",
            Currency::Inr => "INR",
            Currency::Idr => "IDR",
            Currency::Php => "PHP",
            Currency::Thb => "THB",
        }
    }

    pub fn from_db(value: &str) -> Self {
        match value {
            "MYR" => Currency::Myr,
            "EUR" => Currency::Eur,
            "GBP" => Currency::Gbp,
            "SGD" => Currency::Sgd,
            "AUD" => Currency::Aud,
            "CAD" => Currency::Cad,
            "JPY" => Currency::Jpy,
            "KRW" => Currency::Krw,
            "INR" => Currency::Inr,
            "IDR" => Currency::Idr,
            "PHP" => Currency::Php,
            "THB" => Currency::Thb,
            _ => Currency::Usd,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BillingCycle {
    Monthly,
    Yearly,
}

impl BillingCycle {
    pub fn as_str(&self) -> &'static str {
        match self {
            BillingCycle::Monthly => "monthly",
            BillingCycle::Yearly => "yearly",
        }
    }

    pub fn from_db(value: &str) -> Self {
        match value {
            "yearly" => BillingCycle::Yearly,
            _ => BillingCycle::Monthly,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum PlanStatus {
    Trial,
    Active,
    Canceled,
}

impl PlanStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            PlanStatus::Trial => "trial",
            PlanStatus::Active => "active",
            PlanStatus::Canceled => "canceled",
        }
    }

    pub fn from_db(value: &str) -> Self {
        match value {
            "trial" => PlanStatus::Trial,
            "canceled" => PlanStatus::Canceled,
            _ => PlanStatus::Active,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ThemeMode {
    System,
    Light,
    Sage,
    Lavender,
    Ocean,
    Dark,
    Midnight,
    Forest,
    Espresso,
}

impl ThemeMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            ThemeMode::System => "system",
            ThemeMode::Light => "light",
            ThemeMode::Sage => "sage",
            ThemeMode::Lavender => "lavender",
            ThemeMode::Ocean => "ocean",
            ThemeMode::Dark => "dark",
            ThemeMode::Midnight => "midnight",
            ThemeMode::Forest => "forest",
            ThemeMode::Espresso => "espresso",
        }
    }

    pub fn from_db(value: &str) -> Self {
        match value {
            "system" => ThemeMode::System,
            "sage" => ThemeMode::Sage,
            "lavender" => ThemeMode::Lavender,
            "ocean" => ThemeMode::Ocean,
            "dark" => ThemeMode::Dark,
            "midnight" => ThemeMode::Midnight,
            "forest" => ThemeMode::Forest,
            "espresso" => ThemeMode::Espresso,
            _ => ThemeMode::Light,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub id: String,
    pub name: String,
    /// Money stored as integer cents (1/100 unit). Zero floating-point math.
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
    /// Optional local image data URL (PNG, JPEG, or WebP).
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
            currency: Currency::Myr,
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

pub const MAX_NAME_LEN: usize = 80;
pub const MAX_NOTES_LEN: usize = 1000;
pub const MAX_LOGO_DATA_LEN: usize = 720_000;
pub const MAX_REMINDER_OFFSET_DAYS: i32 = 365;
pub const MAX_PRICE_CENTS: i64 = 10_000_000_000; // accommodates high-unit currencies safely

pub fn generate_id(prefix: &str) -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let seq = ID_COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("{prefix}-{nanos:x}-{seq:x}")
}

/// Validates that an optional external URL strictly uses the https:// scheme
/// and rejects dangerous schemes, control characters, whitespace, and embedded credentials.
pub fn validate_https_url(url: &str) -> Result<(), String> {
    let trimmed = url.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    if trimmed.len() > 2048 {
        return Err("Cancel link is too long.".to_string());
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("Cancel link cannot contain spaces or control characters.".to_string());
    }
    if !trimmed.starts_with("https://") {
        return Err("Cancel link must start with https://.".to_string());
    }
    let after_scheme = &trimmed["https://".len()..];
    let authority = after_scheme.split(['/', '?', '#']).next().unwrap_or("");
    if authority.contains('@') {
        return Err("Cancel link cannot include embedded credentials.".to_string());
    }
    let host = authority.split(':').next().unwrap_or("");
    if host.is_empty() || !host.contains('.') || host.starts_with('.') || host.ends_with('.') {
        return Err("Please enter a valid https:// web address.".to_string());
    }
    Ok(())
}

fn decode_base64_value(b: u8) -> Option<u8> {
    match b {
        b'A'..=b'Z' => Some(b - b'A'),
        b'a'..=b'z' => Some(b - b'a' + 26),
        b'0'..=b'9' => Some(b - b'0' + 52),
        b'+' => Some(62),
        b'/' => Some(63),
        _ => None,
    }
}

/// Decodes up to `max_bytes` from the start of a base64 string for magic-byte verification.
fn decode_base64_prefix(b64: &str, max_bytes: usize) -> Option<Vec<u8>> {
    let mut out = Vec::with_capacity(max_bytes);
    let mut buf: u32 = 0;
    let mut bits: u32 = 0;
    for b in b64.bytes() {
        if b == b'=' {
            break;
        }
        let val = decode_base64_value(b)? as u32;
        buf = (buf << 6) | val;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xFF) as u8);
            if out.len() >= max_bytes {
                break;
            }
        }
    }
    Some(out)
}

/// Validates that an optional local logo is a safe preset identifier or raster data URL
/// whose decoded magic-byte header matches its declared MIME type.
pub fn validate_logo_data(logo: &str) -> Result<(), String> {
    let trimmed = logo.trim();
    if trimmed.is_empty() {
        return Ok(());
    }
    if let Some(slug) = trimmed.strip_prefix("preset:") {
        let valid_slug = !slug.is_empty()
            && slug.len() <= 48
            && slug
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
        if valid_slug {
            return Ok(());
        }
        return Err("Invalid logo selection.".to_string());
    }
    if trimmed.len() > MAX_LOGO_DATA_LEN {
        return Err("Logo image is too large. Please pick a smaller image.".to_string());
    }

    if let Some(b64) = trimmed.strip_prefix("data:image/png;base64,") {
        let header = decode_base64_prefix(b64, 8)
            .ok_or_else(|| "Logo image data is not valid PNG.".to_string())?;
        if header.len() >= 8 && header[..8] == [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] {
            return Ok(());
        }
        return Err("Logo image does not match PNG format.".to_string());
    }

    if let Some(b64) = trimmed.strip_prefix("data:image/jpeg;base64,") {
        let header = decode_base64_prefix(b64, 3)
            .ok_or_else(|| "Logo image data is not valid JPEG.".to_string())?;
        if header.len() >= 3 && header[..3] == [0xFF, 0xD8, 0xFF] {
            return Ok(());
        }
        return Err("Logo image does not match JPEG format.".to_string());
    }

    if let Some(b64) = trimmed.strip_prefix("data:image/webp;base64,") {
        let header = decode_base64_prefix(b64, 12)
            .ok_or_else(|| "Logo image data is not valid WebP.".to_string())?;
        if header.len() >= 12 && &header[0..4] == b"RIFF" && &header[8..12] == b"WEBP" {
            return Ok(());
        }
        return Err("Logo image does not match WebP format.".to_string());
    }

    Err("Please choose a PNG, JPEG, or WebP image.".to_string())
}

pub fn validate_plan_fields(
    name: &str,
    price_cents: i64,
    next_charge_date: &str,
    reminder_offset_days: i32,
    cancel_url: Option<&str>,
    logo_data: Option<&str>,
    notes: &str,
) -> Result<(), String> {
    let trimmed_name = name.trim();
    if trimmed_name.is_empty() {
        return Err("Service name is required.".to_string());
    }
    if trimmed_name.chars().count() > MAX_NAME_LEN {
        return Err("Service name must be 80 characters or fewer.".to_string());
    }
    if !(0..=MAX_PRICE_CENTS).contains(&price_cents) {
        return Err("Price is out of range.".to_string());
    }
    if !(0..=MAX_REMINDER_OFFSET_DAYS).contains(&reminder_offset_days) {
        return Err("Reminder timing must be between 0 and 365 days.".to_string());
    }
    parse_iso_date(next_charge_date)?;
    if let Some(url) = cancel_url {
        validate_https_url(url)?;
    }
    if let Some(logo) = logo_data {
        validate_logo_data(logo)?;
    }
    if notes.chars().count() > MAX_NOTES_LEN {
        return Err("Notes must be 1,000 characters or fewer.".to_string());
    }
    Ok(())
}

/// Howard Hinnant's Gregorian calendar conversion: (year, month, day) -> days since 1970-01-01.
pub fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
    let y = if month <= 2 { year - 1 } else { year };
    let era = y.div_euclid(400);
    let yoe = (y - era * 400) as u64;
    let m = month as u64;
    let d = day as u64;
    let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe as i64 - 719_468
}

/// Inverse Gregorian conversion: days since 1970-01-01 -> (year, month, day).
pub fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };
    (year, m as u32, d as u32)
}

pub fn is_leap_year(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

pub fn days_in_month(year: i64, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

pub fn parse_iso_date(value: &str) -> Result<(i64, u32, u32), String> {
    let trimmed = value.trim();
    let bytes = trimmed.as_bytes();
    if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
        return Err("Please pick a valid date (YYYY-MM-DD).".to_string());
    }
    let year: i64 = trimmed[0..4]
        .parse()
        .map_err(|_| "Please pick a valid year.".to_string())?;
    let month: u32 = trimmed[5..7]
        .parse()
        .map_err(|_| "Please pick a valid month.".to_string())?;
    let day: u32 = trimmed[8..10]
        .parse()
        .map_err(|_| "Please pick a valid day.".to_string())?;
    if !(1970..=2100).contains(&year) || !(1..=12).contains(&month) {
        return Err("Date is out of range.".to_string());
    }
    if day < 1 || day > days_in_month(year, month) {
        return Err("Please pick a real calendar date.".to_string());
    }
    Ok((year, month, day))
}

pub fn format_iso_date(year: i64, month: u32, day: u32) -> String {
    format!("{year:04}-{month:02}-{day:02}")
}

pub fn shift_iso_date(value: &str, delta_days: i64) -> Result<String, String> {
    let (y, m, d) = parse_iso_date(value)?;
    let shifted = days_from_civil(y, m, d) + delta_days;
    let (ny, nm, nd) = civil_from_days(shifted);
    Ok(format_iso_date(ny, nm, nd))
}

/// Advances an ISO date by exactly one billing cycle (clamping month-end days safely, e.g., Jan 31 -> Feb 28/29).
pub fn advance_date_by_cycle(value: &str, cycle: &BillingCycle) -> Result<String, String> {
    let (y, m, d) = parse_iso_date(value)?;
    let (ny, nm) = match cycle {
        BillingCycle::Monthly => {
            if m == 12 {
                (y + 1, 1)
            } else {
                (y, m + 1)
            }
        }
        BillingCycle::Yearly => (y + 1, m),
    };
    if ny > 2100 {
        return Err("Next charge date is too far in the future.".to_string());
    }
    let nd = d.min(days_in_month(ny, nm));
    Ok(format_iso_date(ny, nm, nd))
}

/// Advances an ISO date by whole billing cycles until it lands on or after `today`.
pub fn advance_date_to_upcoming(
    value: &str,
    cycle: &BillingCycle,
    today: (i64, u32, u32),
) -> Result<String, String> {
    let (mut y, mut m, mut d) = parse_iso_date(value)?;
    let today_days = days_from_civil(today.0, today.1, today.2);
    if days_from_civil(y, m, d) >= today_days {
        return Ok(format_iso_date(y, m, d));
    }

    let original_day = d;
    for _ in 0..600 {
        match cycle {
            BillingCycle::Monthly => {
                if m == 12 {
                    y += 1;
                    m = 1;
                } else {
                    m += 1;
                }
            }
            BillingCycle::Yearly => {
                y += 1;
            }
        }
        if y > 2100 {
            return Err("Next charge date is too far in the future.".to_string());
        }
        d = original_day.min(days_in_month(y, m));
        if days_from_civil(y, m, d) >= today_days {
            return Ok(format_iso_date(y, m, d));
        }
    }

    Ok(format_iso_date(y, m, d))
}

pub fn today_utc_date() -> (i64, u32, u32) {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    civil_from_days(secs.div_euclid(86_400))
}

pub fn now_iso_utc() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let days = secs.div_euclid(86_400);
    let sod = secs.rem_euclid(86_400);
    let (y, m, d) = civil_from_days(days);
    let hour = sod / 3600;
    let min = (sod % 3600) / 60;
    let sec = sod % 60;
    format!("{y:04}-{m:02}-{d:02}T{hour:02}:{min:02}:{sec:02}Z")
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
        assert!(validate_https_url("file:///etc/passwd").is_err());
        assert!(validate_https_url("data:text/html,<script>alert(1)</script>").is_err());
        assert!(validate_https_url("https://example.com/bad path").is_err());
        assert!(validate_https_url("https://example.com/\r\nSet-Cookie:x=1").is_err());
        assert!(validate_https_url("https://user:pass@example.com/cancel").is_err());
        assert!(validate_https_url("https://nodot").is_err());
    }

    #[test]
    fn validates_safe_raster_logos_and_presets_only() {
        assert!(validate_logo_data("preset:spotify").is_ok());
        assert!(validate_logo_data("preset:google-one").is_ok());
        assert!(validate_logo_data("preset:../evil").is_err());
        assert!(validate_logo_data("preset:").is_err());
        // Valid PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)
        assert!(validate_logo_data("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==").is_ok());
        // Valid JPEG magic bytes (FF D8 FF)
        assert!(validate_logo_data("data:image/jpeg;base64,/9j/4AAQSkZJRg==").is_ok());
        // Valid WebP magic bytes (RIFF....WEBP)
        assert!(validate_logo_data("data:image/webp;base64,UklGRh4AAABXRUJQ").is_ok());
        // Spoofed MIME header (SVG text disguised as PNG)
        assert!(validate_logo_data("data:image/png;base64,PHN2Zz48L3N2Zz4=").is_err());
        assert!(validate_logo_data("data:image/svg+xml;base64,PHN2Zz4=").is_err());
        assert!(validate_logo_data("https://evil.example/logo.png").is_err());
    }

    #[test]
    fn shifts_dates_across_leap_years() {
        assert_eq!(shift_iso_date("2024-03-01", -1).unwrap(), "2024-02-29");
        assert_eq!(shift_iso_date("2026-03-01", -1).unwrap(), "2026-02-28");
        assert_eq!(shift_iso_date("2026-12-31", 1).unwrap(), "2027-01-01");
    }

    #[test]
    fn advances_dates_by_cycle_with_month_end_clamping() {
        assert_eq!(
            advance_date_by_cycle("2026-01-31", &BillingCycle::Monthly).unwrap(),
            "2026-02-28"
        );
        assert_eq!(
            advance_date_by_cycle("2024-01-31", &BillingCycle::Monthly).unwrap(),
            "2024-02-29"
        );
        assert_eq!(
            advance_date_by_cycle("2026-12-15", &BillingCycle::Monthly).unwrap(),
            "2027-01-15"
        );
        assert_eq!(
            advance_date_by_cycle("2024-02-29", &BillingCycle::Yearly).unwrap(),
            "2025-02-28"
        );
        assert_eq!(
            advance_date_to_upcoming("2026-08-31", &BillingCycle::Monthly, (2026, 12, 21)).unwrap(),
            "2026-12-31"
        );
        assert_eq!(
            advance_date_to_upcoming("2027-01-10", &BillingCycle::Monthly, (2026, 12, 21)).unwrap(),
            "2027-01-10"
        );
    }

    #[test]
    fn round_trips_all_currencies() {
        for code in [
            "USD", "MYR", "EUR", "GBP", "SGD", "AUD", "CAD", "JPY", "KRW", "INR", "IDR", "PHP",
            "THB",
        ] {
            assert_eq!(Currency::from_db(code).as_str(), code);
        }
    }

    #[test]
    fn round_trips_all_themes() {
        for theme in [
            "system", "light", "sage", "lavender", "ocean", "dark", "midnight", "forest",
            "espresso",
        ] {
            assert_eq!(ThemeMode::from_db(theme).as_str(), theme);
        }
        assert_eq!(ThemeMode::from_db("unknown"), ThemeMode::Light);
    }
}
