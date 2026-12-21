import { type ChangeEvent, useRef, useState } from "react";
import { Calendar, ImagePlus, Link2, Mail, Plus, Sparkles, X } from "lucide-react";
import { CurrencyDropdown } from "../components/CurrencyDropdown";
import { LogoPickerModal } from "../components/LogoPickerModal";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { toPresetLogoData, type ServiceLogoPreset } from "../data/servicePresets";
import { triggerHaptic } from "../lib/native";
import {
  addDaysToIsoDate,
  addMonthsToIsoDate,
  centsToInputValue,
  formatCents,
  formatFullDate,
  getCurrencyMeta,
  parsePriceInputToCents,
  reminderOffsetLabel,
  sanitizePriceInput,
  todayIsoLocal,
  validateHttpsUrl,
  validateImageMagicBytes,
  type AppSettings,
  type BillingCycle,
  type Currency,
  type ParsedReceiptDraft,
  type Plan,
  type PlanStatus,
  type UpsertPlanInput,
} from "../types/subscription";

type AddTab = "manual" | "email";

const REMINDER_PRESETS = [
  { label: "Same day", days: 0 },
  { label: "1 day", days: 1 },
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
] as const;

const MAX_LOGO_BYTES = 512 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

interface AddPlanProps {
  settings: AppSettings;
  editingPlan?: Plan | null;
  onSave: (input: UpsertPlanInput) => Promise<void>;
  onParseEmail: (rawText: string) => Promise<ParsedReceiptDraft>;
  onCancel?: () => void;
}

export function AddPlan({
  settings,
  editingPlan,
  onSave,
  onParseEmail,
  onCancel,
}: AddPlanProps) {
  const initialOffset =
    editingPlan?.reminderOffsetDays ?? settings.defaultReminderOffsetDays;
  const isPreset = REMINDER_PRESETS.some((p) => p.days === initialOffset);

  const [tab, setTab] = useState<AddTab>("manual");
  const [name, setName] = useState(editingPlan?.name ?? "");
  const [priceInput, setPriceInput] = useState(
    editingPlan ? centsToInputValue(editingPlan.priceCents, editingPlan.currency) : ""
  );
  const [currency, setCurrency] = useState<Currency>(
    editingPlan?.currency ?? settings.currency
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    editingPlan?.billingCycle ?? "monthly"
  );
  const [status, setStatus] = useState<PlanStatus>(editingPlan?.status ?? "active");
  const [nextChargeDate, setNextChargeDate] = useState(
    editingPlan?.nextChargeDate ?? addDaysToIsoDate(todayIsoLocal(), 1)
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    editingPlan?.reminderEnabled ?? true
  );
  const [reminderOffsetDays, setReminderOffsetDays] = useState(initialOffset);
  const [useCustomOffset, setUseCustomOffset] = useState(!isPreset);
  const [cancelUrl, setCancelUrl] = useState(editingPlan?.cancelUrl ?? "");
  const [logoData, setLogoData] = useState<string | null>(
    editingPlan?.logoData ?? null
  );
  const [notes, setNotes] = useState(editingPlan?.notes ?? "");

  const [emailText, setEmailText] = useState("");
  const [draftPreview, setDraftPreview] = useState<ParsedReceiptDraft | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showLogoPicker, setShowLogoPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectPresetLogo = (preset: ServiceLogoPreset) => {
    setError(null);
    triggerHaptic();
    setLogoData(toPresetLogoData(preset.id));
    if (!name.trim()) {
      setName(preset.name);
    }
    if (!cancelUrl.trim() && preset.manageUrl) {
      setCancelUrl(preset.manageUrl);
    }
  };

  const handleLogoPick = async (event: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError("Please pick a PNG, JPEG, or WebP image.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setError("Please pick an image smaller than 512 KB.");
      return;
    }

    try {
      const headerBuf = await file.slice(0, 12).arrayBuffer();
      if (!validateImageMagicBytes(headerBuf, file.type)) {
        setError("That file does not look like a valid PNG, JPEG, or WebP image.");
        return;
      }
    } catch {
      setError("Could not verify that image. Please try another one.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoData(reader.result);
      }
    };
    reader.onerror = () => {
      setError("Could not read that image. Please try another one.");
    };
    reader.readAsDataURL(file);
  };

  const handleAutoFill = async () => {
    setError(null);
    if (!emailText.trim()) {
      setError("Please paste a receipt email first.");
      return;
    }

    setIsParsing(true);
    try {
      const draft = await onParseEmail(emailText);
      setDraftPreview(draft);
      if (draft.name) setName(draft.name);
      if (draft.priceCents !== null) {
        setPriceInput(centsToInputValue(draft.priceCents, draft.currency ?? currency));
      }
      if (draft.currency) setCurrency(draft.currency);
      if (draft.billingCycle) setBillingCycle(draft.billingCycle);
      if (draft.nextChargeDate) setNextChargeDate(draft.nextChargeDate);
      if (draft.status) setStatus(draft.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that email.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter a service name.");
      return;
    }

    const priceCents = parsePriceInputToCents(priceInput);
    if (priceCents === null) {
      setError("Please enter a valid price, like 10.99.");
      return;
    }

    const urlError = validateHttpsUrl(cancelUrl);
    if (urlError) {
      setError(urlError);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        id: editingPlan?.id ?? null,
        name: trimmedName,
        priceCents,
        currency,
        billingCycle,
        status,
        nextChargeDate,
        reminderOffsetDays: Math.max(0, Math.min(365, Math.trunc(reminderOffsetDays))),
        reminderEnabled,
        cancelUrl: cancelUrl.trim() || null,
        logoData,
        notes: notes.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this plan.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-5">
      <div className="flex min-h-[44px] items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-tight">
          {editingPlan ? "Edit Plan" : "Add a Plan"}
        </h1>
        {editingPlan && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-2 text-sm font-medium text-[var(--color-text-secondary)]"
          >
            Cancel
          </button>
        )}
      </div>

      {!editingPlan && (
        <div
          role="tablist"
          aria-label="Add method"
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            onClick={() => setTab("manual")}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
              tab === "manual"
                ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            Manual
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "email"}
            onClick={() => setTab("email")}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition-colors ${
              tab === "email"
                ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            <Mail size={15} />
            Paste Email
          </button>
        </div>
      )}

      {tab === "email" && !editingPlan && (
        <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
          <label className="block text-sm font-semibold" htmlFor="receipt-email">
            Receipt or trial email
          </label>
          <textarea
            id="receipt-email"
            rows={5}
            maxLength={16000}
            value={emailText}
            onChange={(e) => setEmailText(e.target.value)}
            placeholder="Paste text like: Thanks for trying Netflix! Renews Dec 21 at $10.99/mo."
            className="w-full resize-none rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAutoFill}
            disabled={isParsing}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--radius-control)] bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-contrast)] disabled:opacity-60"
          >
            <Sparkles size={16} />
            {isParsing ? "Reading email..." : "Auto-Fill from Email"}
          </button>

          {draftPreview && (
            <div className="space-y-1.5 rounded-[var(--radius-control)] bg-[var(--color-accent-soft)] p-3 text-xs text-[var(--color-text)]">
              <p className="font-semibold text-[var(--color-accent)]">
                Details filled in below — please review before saving.
              </p>
              <p>
                {draftPreview.name ?? "Unknown service"} ·{" "}
                {draftPreview.priceCents !== null
                  ? formatCents(
                      draftPreview.priceCents,
                      draftPreview.currency ?? currency
                    )
                  : "No price found"}{" "}
                ·{" "}
                {draftPreview.nextChargeDate
                  ? formatFullDate(draftPreview.nextChargeDate)
                  : "No date found"}
              </p>
              {draftPreview.warnings.map((warning, idx) => (
                <p key={idx} className="text-[var(--color-trial-text)]">
                  {warning}
                </p>
              ))}
              <button
                type="button"
                onClick={() => setTab("manual")}
                className="mt-1 inline-flex min-h-[36px] items-center font-semibold text-[var(--color-accent)]"
              >
                Review details ›
              </button>
            </div>
          )}
        </div>
      )}

      {(tab === "manual" || editingPlan || draftPreview !== null) && (
        <div className="space-y-4">
          <div className="flex flex-col items-center py-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoPick}
              className="hidden"
            />
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowLogoPicker(true)}
                aria-label="Choose logo photo"
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
              >
                {logoData ? (
                  <ServiceAvatar name={name || "Service"} logoData={logoData} size="xl" />
                ) : (
                  <ImagePlus size={26} className="text-[var(--color-text-secondary)]" />
                )}
              </button>
              <button
                type="button"
                aria-label={logoData ? "Remove logo photo" : "Add logo photo"}
                onClick={() =>
                  logoData ? setLogoData(null) : setShowLogoPicker(true)
                }
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--color-bg)] bg-[var(--color-accent)] text-white shadow-sm"
              >
                {logoData ? <X size={14} /> : <Plus size={15} />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="service-name" className="text-sm font-semibold">
              Service Name
            </label>
            <input
              id="service-name"
              type="text"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Netflix"
              className="min-h-[48px] w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="plan-price" className="text-sm font-semibold">
                Price ({getCurrencyMeta(currency).symbol.trim()})
              </label>
              <input
                id="plan-price"
                type="text"
                inputMode="decimal"
                maxLength={10}
                value={priceInput}
                onChange={(e) => setPriceInput(sanitizePriceInput(e.target.value))}
                onBlur={() => {
                  const cents = parsePriceInputToCents(priceInput);
                  if (cents !== null) {
                    setPriceInput(centsToInputValue(cents, currency));
                  }
                }}
                placeholder="10.99"
                className="min-h-[48px] w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm font-medium text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-semibold">Cycle</span>
              <div className="grid grid-cols-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1">
                {(["monthly", "yearly"] as BillingCycle[]).map((cycle) => (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold capitalize transition-colors ${
                      billingCycle === cycle
                        ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                        : "text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {cycle}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold">Plan Type</span>
              <div className="grid grid-cols-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1">
                {(["active", "trial"] as PlanStatus[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStatus(option)}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold capitalize transition-colors ${
                      status === option
                        ? option === "trial"
                          ? "bg-[var(--color-trial-soft)] text-[var(--color-trial-text)]"
                          : "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
                        : "text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {option === "trial" ? "Free trial" : "Paid"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="plan-currency" className="text-sm font-semibold">
                Currency
              </label>
              <CurrencyDropdown
                id="plan-currency"
                value={currency}
                onChange={setCurrency}
                fullWidth
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="next-charge-date" className="text-sm font-semibold">
              Next Charge Date
            </label>
            <div className="flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5">
              <Calendar size={18} className="shrink-0 text-[var(--color-text-secondary)]" />
              <input
                id="next-charge-date"
                type="date"
                value={nextChargeDate}
                onChange={(e) => setNextChargeDate(e.target.value)}
                className="w-full bg-transparent text-sm text-[var(--color-text)] focus:outline-none"
              />
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Quick charge dates"
            >
              {(
                [
                  { label: "+7 days", iso: addDaysToIsoDate(todayIsoLocal(), 7) },
                  { label: "+14 days", iso: addDaysToIsoDate(todayIsoLocal(), 14) },
                  { label: "+1 month", iso: addMonthsToIsoDate(todayIsoLocal(), 1) },
                  { label: "+1 year", iso: addMonthsToIsoDate(todayIsoLocal(), 12) },
                ] as const
              ).map((chip) => {
                const active = nextChargeDate === chip.iso;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      setNextChargeDate(chip.iso);
                    }}
                    className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-all active:scale-[0.97] ${
                      active
                        ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                        : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Remind me before it charges</span>
              <ToggleSwitch
                checked={reminderEnabled}
                onChange={setReminderEnabled}
                label="Remind me before it charges"
              />
            </div>

            {reminderEnabled && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {REMINDER_PRESETS.map((preset) => {
                    const selected = !useCustomOffset && reminderOffsetDays === preset.days;
                    return (
                      <button
                        key={preset.days}
                        type="button"
                        onClick={() => {
                          setUseCustomOffset(false);
                          setReminderOffsetDays(preset.days);
                        }}
                        className={`min-h-[38px] rounded-full px-3 text-xs font-semibold transition-colors ${
                          selected
                            ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                            : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setUseCustomOffset(true)}
                    className={`min-h-[38px] rounded-full px-3 text-xs font-semibold transition-colors ${
                      useCustomOffset
                        ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                        : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                    }`}
                  >
                    Custom
                  </button>
                </div>

                <div className="flex min-h-[44px] items-center justify-between rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm">
                  <span className="text-[var(--color-text-secondary)]">Alert timing</span>
                  {useCustomOffset ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        max={365}
                        aria-label="Custom reminder days"
                        value={reminderOffsetDays}
                        onChange={(e) => {
                          const parsed = Number.parseInt(e.target.value, 10);
                          setReminderOffsetDays(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
                        }}
                        className="w-16 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-right text-sm font-semibold text-[var(--color-accent)] focus:outline-none"
                      />
                      <span className="text-xs font-semibold text-[var(--color-accent)]">
                        days before
                      </span>
                    </div>
                  ) : (
                    <span className="font-semibold text-[var(--color-accent)]">
                      {reminderOffsetLabel(reminderOffsetDays)}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cancel-url" className="text-sm font-semibold">
              Cancel Link (optional)
            </label>
            <div className="flex min-h-[48px] items-center gap-2.5 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5">
              <Link2 size={18} className="shrink-0 text-[var(--color-text-secondary)]" />
              <input
                id="cancel-url"
                type="url"
                value={cancelUrl}
                onChange={(e) => setCancelUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="plan-notes" className="text-sm font-semibold">
              Notes (optional)
            </label>
            <input
              id="plan-notes"
              type="text"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Shared family plan"
              className="min-h-[48px] w-full rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[var(--radius-control)] bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger)]"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="min-h-[52px] w-full rounded-[var(--radius-control)] bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)] transition-all hover:bg-[var(--color-accent-hover)] active:scale-[0.985] disabled:opacity-60"
          >
            {isSaving ? "Saving..." : editingPlan ? "Save Changes" : "Save Plan"}
          </button>
        </div>
      )}

      <LogoPickerModal
        open={showLogoPicker}
        selectedLogoData={logoData}
        onSelectPreset={handleSelectPresetLogo}
        onChooseDevicePhoto={() => fileInputRef.current?.click()}
        onClose={() => setShowLogoPicker(false)}
      />
    </section>
  );
}
