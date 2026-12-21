use crate::models::{
    days_from_civil, days_in_month, format_iso_date, today_utc_date, BillingCycle, Currency,
    ParsedReceiptDraft, PlanStatus,
};

/// Hard upper bound on pasted email length to keep parsing fast and bounded.
pub const MAX_RECEIPT_TEXT_BYTES: usize = 16_384;

const KNOWN_SERVICES: &[(&str, &str)] = &[
    ("youtube premium", "YouTube Premium"),
    ("youtube music", "YouTube Music"),
    ("apple tv+", "Apple TV+"),
    ("apple tv plus", "Apple TV+"),
    ("apple music", "Apple Music"),
    ("apple one", "Apple One"),
    ("icloud+", "iCloud+"),
    ("icloud", "iCloud+"),
    ("spotify", "Spotify"),
    ("netflix", "Netflix"),
    ("chatgpt", "ChatGPT"),
    ("openai", "ChatGPT"),
    ("claude", "Claude"),
    ("anthropic", "Claude"),
    ("disney+", "Disney+"),
    ("disney plus", "Disney+"),
    ("prime video", "Prime Video"),
    ("amazon prime", "Amazon Prime"),
    ("adobe creative cloud", "Adobe Creative Cloud"),
    ("adobe", "Adobe Creative Cloud"),
    ("microsoft 365", "Microsoft 365"),
    ("office 365", "Microsoft 365"),
    ("google one", "Google One"),
    ("grabunlimited", "GrabUnlimited"),
    ("grab unlimited", "GrabUnlimited"),
    ("playstation plus", "PlayStation Plus"),
    ("xbox game pass", "Xbox Game Pass"),
    ("kindle unlimited", "Kindle Unlimited"),
    ("linkedin premium", "LinkedIn Premium"),
    ("crunchyroll", "Crunchyroll"),
    ("grammarly", "Grammarly"),
    ("1password", "1Password"),
    ("dropbox", "Dropbox"),
    ("notion", "Notion"),
    ("figma", "Figma"),
    ("canva", "Canva"),
    ("duolingo", "Duolingo"),
    ("nordvpn", "NordVPN"),
    ("proton", "Proton"),
    ("headspace", "Headspace"),
    ("strava", "Strava"),
    ("slack", "Slack"),
    ("zoom", "Zoom"),
    ("hulu", "Hulu"),
    ("calm", "Calm"),
    ("max", "Max"),
];

const MONTHS: &[(&str, u32)] = &[
    ("january", 1),
    ("jan", 1),
    ("february", 2),
    ("feb", 2),
    ("march", 3),
    ("mar", 3),
    ("april", 4),
    ("apr", 4),
    ("may", 5),
    ("june", 6),
    ("jun", 6),
    ("july", 7),
    ("jul", 7),
    ("august", 8),
    ("aug", 8),
    ("september", 9),
    ("sept", 9),
    ("sep", 9),
    ("october", 10),
    ("oct", 10),
    ("november", 11),
    ("nov", 11),
    ("december", 12),
    ("dec", 12),
];

/// Safe, linear-scan, length-limited receipt email parser.
/// Uses no unbounded backtracking patterns.
pub fn parse_receipt(raw_text: &str) -> Result<ParsedReceiptDraft, String> {
    parse_receipt_with_today(raw_text, today_utc_date())
}

pub fn parse_receipt_with_today(
    raw_text: &str,
    today: (i64, u32, u32),
) -> Result<ParsedReceiptDraft, String> {
    if raw_text.len() > MAX_RECEIPT_TEXT_BYTES {
        return Err("Pasted text is too long. Please trim it to the receipt section.".to_string());
    }

    let trimmed = raw_text.trim();
    if trimmed.is_empty() {
        return Err("Please paste a receipt email first.".to_string());
    }

    let lower = trimmed.to_ascii_lowercase();
    let mut warnings = Vec::new();

    let name = detect_service_name(trimmed, &lower);
    let (price_cents, currency) = detect_price(&lower);
    let billing_cycle = detect_billing_cycle(&lower);
    let status = detect_status(&lower);
    let next_charge_date = detect_date(&lower, today);

    if name.is_none() && price_cents.is_none() && next_charge_date.is_none() {
        warnings.push("We couldn't find many details — please fill them in below.".to_string());
    }

    Ok(ParsedReceiptDraft {
        name,
        price_cents,
        currency,
        billing_cycle,
        next_charge_date,
        status,
        warnings,
    })
}

fn is_word_boundary(bytes: &[u8], idx: usize) -> bool {
    if idx >= bytes.len() {
        return true;
    }
    !bytes[idx].is_ascii_alphanumeric()
}

fn detect_service_name(original: &str, lower: &str) -> Option<String> {
    let bytes = lower.as_bytes();
    for (needle, display) in KNOWN_SERVICES {
        let mut start = 0;
        while let Some(pos) = lower[start..].find(needle) {
            let abs = start + pos;
            let end = abs + needle.len();
            let left_ok = abs == 0 || is_word_boundary(bytes, abs - 1);
            let right_ok = is_word_boundary(bytes, end);
            if left_ok && right_ok {
                return Some((*display).to_string());
            }
            start = abs + 1;
        }
    }

    // Fallback: extract short phrase after common receipt greetings.
    for prefix in [
        "thanks for trying ",
        "thank you for trying ",
        "welcome to ",
        "subscription to ",
        "receipt from ",
        "your trial of ",
    ] {
        if let Some(pos) = lower.find(prefix) {
            let slice = &original[pos + prefix.len()..];
            let candidate: String = slice
                .split(['!', '.', '\n', '\r', ',', ';'])
                .next()
                .unwrap_or("")
                .trim()
                .split(" at ")
                .next()
                .unwrap_or("")
                .split(" has ")
                .next()
                .unwrap_or("")
                .split(" will ")
                .next()
                .unwrap_or("")
                .split(" renews ")
                .next()
                .unwrap_or("")
                .trim()
                .chars()
                .take(48)
                .collect();
            if candidate.len() >= 2 && candidate.chars().any(|c| c.is_ascii_alphabetic()) {
                return Some(candidate);
            }
        }
    }

    None
}

fn parse_amount_to_cents(slice: &str) -> Option<(i64, usize)> {
    let bytes = slice.as_bytes();
    let mut i = 0;
    while i < bytes.len() && (bytes[i] == b' ' || bytes[i] == b'\t') {
        i += 1;
    }

    let num_start = i;
    while i < bytes.len() && (bytes[i].is_ascii_digit() || bytes[i] == b',' || bytes[i] == b'.') {
        i += 1;
    }
    let token = slice[num_start..i].trim_end_matches(['.', ',']);
    if token.is_empty() || !token.bytes().any(|b| b.is_ascii_digit()) {
        return None;
    }

    let mut parts = token.split('.');
    let whole_str = parts.next()?.replace(',', "");
    let frac_str = parts.next();
    if parts.next().is_some() {
        return None;
    }

    let whole: i64 = whole_str.parse().ok()?;
    let cents_part: i64 = match frac_str {
        None => 0,
        Some("") => 0,
        Some(f) if f.len() == 1 => f.parse::<i64>().ok()? * 10,
        Some(f) if f.len() == 2 => f.parse::<i64>().ok()?,
        Some(f) => f[..2].parse::<i64>().ok()?,
    };

    let total = whole.checked_mul(100)?.checked_add(cents_part)?;
    if !(0..=100_000_000).contains(&total) {
        return None;
    }
    Some((total, i))
}

fn detect_price(lower: &str) -> (Option<i64>, Option<Currency>) {
    let patterns: &[(&str, Currency)] = &[
        ("rm", Currency::Myr),
        ("myr", Currency::Myr),
        ("s$", Currency::Sgd),
        ("sgd", Currency::Sgd),
        ("a$", Currency::Aud),
        ("aud", Currency::Aud),
        ("c$", Currency::Cad),
        ("cad", Currency::Cad),
        ("us$", Currency::Usd),
        ("usd", Currency::Usd),
        ("$", Currency::Usd),
        ("€", Currency::Eur),
        ("eur", Currency::Eur),
        ("£", Currency::Gbp),
        ("gbp", Currency::Gbp),
        ("¥", Currency::Jpy),
        ("jpy", Currency::Jpy),
        ("₩", Currency::Krw),
        ("krw", Currency::Krw),
        ("₹", Currency::Inr),
        ("inr", Currency::Inr),
        ("rp", Currency::Idr),
        ("idr", Currency::Idr),
        ("₱", Currency::Php),
        ("php", Currency::Php),
        ("฿", Currency::Thb),
        ("thb", Currency::Thb),
    ];

    let bytes = lower.as_bytes();
    for (marker, currency) in patterns {
        let mut search_from = 0;
        while let Some(pos) = lower[search_from..].find(marker) {
            let abs = search_from + pos;
            let after = abs + marker.len();
            let symbol_only = matches!(*marker, "$" | "€" | "£" | "¥" | "₩" | "₹" | "₱" | "฿");
            let left_ok = symbol_only || abs == 0 || !bytes[abs - 1].is_ascii_alphabetic();
            if left_ok && after < lower.len() {
                if let Some((cents, _)) = parse_amount_to_cents(&lower[after..]) {
                    if cents > 0 {
                        return (Some(cents), Some(currency.clone()));
                    }
                }
            }
            search_from = abs + marker.len();
        }
    }

    (None, None)
}

fn detect_billing_cycle(lower: &str) -> Option<BillingCycle> {
    if lower.contains("/yr")
        || lower.contains("/year")
        || lower.contains("per year")
        || lower.contains("yearly")
        || lower.contains("annual")
        || lower.contains("every year")
        || lower.contains("a year")
    {
        return Some(BillingCycle::Yearly);
    }
    if lower.contains("/mo")
        || lower.contains("/month")
        || lower.contains("per month")
        || lower.contains("monthly")
        || lower.contains("every month")
        || lower.contains("a month")
    {
        return Some(BillingCycle::Monthly);
    }
    None
}

fn detect_status(lower: &str) -> Option<PlanStatus> {
    if lower.contains("free trial")
        || lower.contains("trial ends")
        || lower.contains("trial period")
        || lower.contains("thanks for trying")
        || lower.contains("thank you for trying")
        || lower.contains("your trial")
        || lower.contains("days left")
    {
        return Some(PlanStatus::Trial);
    }
    if lower.contains("canceled") || lower.contains("cancelled") {
        return Some(PlanStatus::Canceled);
    }
    if lower.contains("renews")
        || lower.contains("renewal")
        || lower.contains("next billing")
        || lower.contains("next charge")
    {
        return Some(PlanStatus::Active);
    }
    None
}

fn resolve_year(today: (i64, u32, u32), month: u32, day: u32, explicit_year: Option<i64>) -> Option<String> {
    let year = if let Some(y) = explicit_year {
        y
    } else {
        let candidate_days = days_from_civil(today.0, month, day.min(days_in_month(today.0, month)));
        let today_days = days_from_civil(today.0, today.1, today.2);
        if candidate_days < today_days {
            today.0 + 1
        } else {
            today.0
        }
    };
    if !(1970..=2100).contains(&year) || day < 1 || day > days_in_month(year, month) {
        return None;
    }
    Some(format_iso_date(year, month, day))
}

fn detect_iso_date(lower: &str) -> Option<String> {
    let bytes = lower.as_bytes();
    if bytes.len() < 10 {
        return None;
    }
    for i in 0..=bytes.len() - 10 {
        if bytes[i + 4] == b'-'
            && bytes[i + 7] == b'-'
            && bytes[i..i + 4].iter().all(u8::is_ascii_digit)
            && bytes[i + 5..i + 7].iter().all(u8::is_ascii_digit)
            && bytes[i + 8..i + 10].iter().all(u8::is_ascii_digit)
        {
            let year: i64 = lower[i..i + 4].parse().ok()?;
            let month: u32 = lower[i + 5..i + 7].parse().ok()?;
            let day: u32 = lower[i + 8..i + 10].parse().ok()?;
            if (1970..=2100).contains(&year)
                && (1..=12).contains(&month)
                && day >= 1
                && day <= days_in_month(year, month)
            {
                return Some(format_iso_date(year, month, day));
            }
        }
    }
    None
}

fn detect_month_name_date(lower: &str, today: (i64, u32, u32)) -> Option<String> {
    let tokens: Vec<&str> = lower
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|t| !t.is_empty())
        .collect();

    for (idx, token) in tokens.iter().enumerate() {
        let Some(&(_, month)) = MONTHS.iter().find(|(name, _)| name == token) else {
            continue;
        };

        // Pattern A: "Dec 21, 2026" or "Dec 21"
        if let Some(next) = tokens.get(idx + 1) {
            if let Ok(day) = next.parse::<u32>() {
                if (1..=31).contains(&day) {
                    let year = tokens
                        .get(idx + 2)
                        .and_then(|t| if t.len() == 4 { t.parse::<i64>().ok() } else { None });
                    if let Some(date) = resolve_year(today, month, day, year) {
                        return Some(date);
                    }
                }
            }
        }

        // Pattern B: "21 Dec 2026" or "21 Dec"
        if idx > 0 {
            if let Ok(day) = tokens[idx - 1].parse::<u32>() {
                if (1..=31).contains(&day) {
                    let year = tokens
                        .get(idx + 1)
                        .and_then(|t| if t.len() == 4 { t.parse::<i64>().ok() } else { None });
                    if let Some(date) = resolve_year(today, month, day, year) {
                        return Some(date);
                    }
                }
            }
        }
    }

    None
}

fn detect_date(lower: &str, today: (i64, u32, u32)) -> Option<String> {
    detect_iso_date(lower).or_else(|| detect_month_name_date(lower, today))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_oversized_or_empty_receipt_text() {
        assert!(parse_receipt("   ").is_err());
        let oversized = "a".repeat(MAX_RECEIPT_TEXT_BYTES + 1);
        assert!(parse_receipt(&oversized).is_err());
    }

    #[test]
    fn parses_trial_receipt_usd() {
        let draft = parse_receipt_with_today(
            "Thanks for trying Netflix! Renews Dec 21 at $10.99/mo.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(draft.name.as_deref(), Some("Netflix"));
        assert_eq!(draft.price_cents, Some(1099));
        assert_eq!(draft.currency, Some(Currency::Usd));
        assert_eq!(draft.billing_cycle, Some(BillingCycle::Monthly));
        assert_eq!(draft.next_charge_date.as_deref(), Some("2026-12-21"));
        assert_eq!(draft.status, Some(PlanStatus::Trial));
    }

    #[test]
    fn parses_malaysian_ringgit_and_yearly_cycle() {
        let draft = parse_receipt_with_today(
            "Your Spotify renewal is scheduled for 2027-01-15 at RM 159.00 per year.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(draft.name.as_deref(), Some("Spotify"));
        assert_eq!(draft.price_cents, Some(15900));
        assert_eq!(draft.currency, Some(Currency::Myr));
        assert_eq!(draft.billing_cycle, Some(BillingCycle::Yearly));
        assert_eq!(draft.next_charge_date.as_deref(), Some("2027-01-15"));
    }

    #[test]
    fn parses_euro_currency_natively() {
        let draft = parse_receipt_with_today(
            "Receipt from Notion: €12.50/month, next billing 24 Jan 2027.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(draft.name.as_deref(), Some("Notion"));
        assert_eq!(draft.price_cents, Some(1250));
        assert_eq!(draft.currency, Some(Currency::Eur));
        assert_eq!(draft.billing_cycle, Some(BillingCycle::Monthly));
        assert_eq!(draft.status, Some(PlanStatus::Active));
        assert_eq!(draft.next_charge_date.as_deref(), Some("2027-01-24"));
        assert!(draft.warnings.is_empty());
    }

    #[test]
    fn handles_malformed_and_partial_dates() {
        let invalid_iso = parse_receipt_with_today(
            "Spotify receipt for $11.99/mo on 2026-13-45.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(invalid_iso.name.as_deref(), Some("Spotify"));
        assert_eq!(invalid_iso.price_cents, Some(1199));
        assert_eq!(invalid_iso.next_charge_date, None);

        let invalid_feb = parse_receipt_with_today(
            "iCloud+ renews Feb 30, 2026 at $0.99/mo.",
            (2026, 1, 10),
        )
        .expect("draft");
        assert_eq!(invalid_feb.next_charge_date, None);

        let partial_month = parse_receipt_with_today(
            "ChatGPT renewal in Dec for $20.00 monthly.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(partial_month.name.as_deref(), Some("ChatGPT"));
        assert_eq!(partial_month.next_charge_date, None);
    }

    #[test]
    fn handles_missing_price_and_multiple_prices_safely() {
        let no_price = parse_receipt_with_today(
            "Welcome to Figma! Your free trial ends 2026-12-30.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(no_price.name.as_deref(), Some("Figma"));
        assert_eq!(no_price.price_cents, None);
        assert_eq!(no_price.status, Some(PlanStatus::Trial));
        assert_eq!(no_price.next_charge_date.as_deref(), Some("2026-12-30"));

        let multi_price = parse_receipt_with_today(
            "YouTube Premium: RM 17.90/mo (save vs RM 214.80/yr). Next charge Jan 5, 2027.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(multi_price.name.as_deref(), Some("YouTube Premium"));
        assert_eq!(multi_price.price_cents, Some(1790));
        assert_eq!(multi_price.currency, Some(Currency::Myr));
        assert_eq!(multi_price.next_charge_date.as_deref(), Some("2027-01-05"));
    }

    #[test]
    fn handles_unicode_and_non_english_text_without_panicking() {
        let draft = parse_receipt_with_today(
            "🎉 Terima kasih! Langganan Netflix anda diperbaharui pada 2027-01-12 — RM 45.00/mo ✨ 日本語 café İstanbul",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(draft.name.as_deref(), Some("Netflix"));
        assert_eq!(draft.price_cents, Some(4500));
        assert_eq!(draft.currency, Some(Currency::Myr));
        assert_eq!(draft.next_charge_date.as_deref(), Some("2027-01-12"));

        let unknown = parse_receipt_with_today("こんにちは 🎉 これはテストです", (2026, 12, 20))
            .expect("draft");
        assert_eq!(unknown.name, None);
        assert!(!unknown.warnings.is_empty());
    }

    #[test]
    fn falls_back_to_greeting_service_name_when_not_in_known_list() {
        let draft = parse_receipt_with_today(
            "Thanks for trying Pixel Notes! Renews Dec 28 at $4.99/mo.",
            (2026, 12, 20),
        )
        .expect("draft");
        assert_eq!(draft.name.as_deref(), Some("Pixel Notes"));
        assert_eq!(draft.price_cents, Some(499));
        assert_eq!(draft.status, Some(PlanStatus::Trial));
    }

    #[test]
    fn handles_adversarial_redos_like_input_in_linear_time() {
        let adversarial = format!("{}$1.00", "RM 999999999999.999999 ".repeat(700));
        assert!(adversarial.len() <= MAX_RECEIPT_TEXT_BYTES);
        let result = parse_receipt_with_today(&adversarial, (2026, 12, 20));
        assert!(result.is_ok());
    }
}
