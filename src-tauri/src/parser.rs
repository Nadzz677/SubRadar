use crate::models::ParsedReceiptDraft;

/// Hard upper bound on pasted email length to keep parsing fast and bounded.
pub const MAX_RECEIPT_TEXT_BYTES: usize = 16_384;

/// Dedicated stub for safe, length-limited receipt email parsing.
/// Full parsing rules will be implemented in a later phase using linear scans
/// without unbounded backtracking.
pub fn parse_receipt(raw_text: &str) -> Result<ParsedReceiptDraft, String> {
    if raw_text.len() > MAX_RECEIPT_TEXT_BYTES {
        return Err("Pasted text is too long. Please trim it to the receipt section.".to_string());
    }

    let trimmed = raw_text.trim();
    if trimmed.is_empty() {
        return Err("Please paste a receipt email first.".to_string());
    }

    Ok(ParsedReceiptDraft {
        warnings: vec!["Automatic receipt reading is coming in the next phase.".to_string()],
        ..ParsedReceiptDraft::default()
    })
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
    fn returns_draft_stub_for_valid_text() {
        let draft = parse_receipt("Thanks for trying Example App!").expect("draft");
        assert!(!draft.warnings.is_empty());
    }
}
