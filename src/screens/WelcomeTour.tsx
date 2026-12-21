import { type TouchEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  Clock,
  Link2,
  Mail,
  Palette,
  PieChart,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { SubRadarLogo } from "../components/SubRadarLogo";
import { ToggleSwitch } from "../components/ToggleSwitch";
import { assignDistinctColors } from "../data/servicePresets";
import { triggerHaptic } from "../lib/native";

interface WelcomeTourProps {
  onComplete: (enableReminders: boolean) => void;
  onRequestExit?: () => void;
}

const SLIDES = [
  {
    title: "Every plan in one calm place",
    body: "See your monthly and yearly spending clearly, with visual breakdowns for every active plan.",
  },
  {
    title: "Catch free trials before they charge",
    body: "Pick how early you want a nudge: same day, 1 day, 3 days, a week, or your own custom schedule.",
  },
  {
    title: "Add a plan in seconds",
    body: "Pick a popular icon or paste a receipt email to prefill your plan and official cancel link.",
  },
  {
    title: "Private on your phone",
    body: "No bank login needed. Your plans stay on this device, with optional local backups anytime.",
  },
] as const;

const SWIPE_THRESHOLD_PX = 48;

const PREVIEW_BAR_ITEMS = [
  { name: "Spotify", logoData: "preset:spotify", percent: 30 },
  { name: "Google One", logoData: "preset:google-one", percent: 44 },
  { name: "Netflix", logoData: "preset:netflix", percent: 26 },
];

export function WelcomeTour({ onComplete, onRequestExit }: WelcomeTourProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [remindersOn, setRemindersOn] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const isLast = step === SLIDES.length - 1;
  const slide = SLIDES[step];
  const barColors = assignDistinctColors(PREVIEW_BAR_ITEMS);

  const goToStep = (target: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, target));
    if (clamped === step) return;
    triggerHaptic();
    setDirection(clamped > step ? "next" : "back");
    setStep(clamped);
  };

  const handleNext = () => {
    triggerHaptic();
    if (isLast) {
      onComplete(remindersOn);
    } else {
      setDirection("next");
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    triggerHaptic();
    if (step > 0) {
      setDirection("back");
      setStep((prev) => prev - 1);
    } else {
      onRequestExit?.();
    }
  };

  const handleSkip = () => {
    triggerHaptic();
    onComplete(false);
  };

  useEffect(() => {
    const onAndroidBack = () => {
      if (step > 0) {
        setDirection("back");
        setStep((prev) => prev - 1);
      } else {
        onRequestExit?.();
      }
    };
    window.addEventListener("subradar-back", onAndroidBack);
    return () => window.removeEventListener("subradar-back", onAndroidBack);
  }, [step, onRequestExit]);

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = event.changedTouches[0]?.clientX;
    if (typeof endX !== "number") return;
    const deltaX = endX - touchStartX.current;
    touchStartX.current = null;
    if (deltaX <= -SWIPE_THRESHOLD_PX && step < SLIDES.length - 1) {
      triggerHaptic();
      setDirection("next");
      setStep((prev) => prev + 1);
    } else if (deltaX >= SWIPE_THRESHOLD_PX && step > 0) {
      triggerHaptic();
      setDirection("back");
      setStep((prev) => prev - 1);
    }
  };

  const animClass = direction === "next" ? "tour-enter-next" : "tour-enter-back";

  return (
    <section
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-x-hidden px-5"
      style={{
        paddingTop: "calc(18px + var(--safe-top))",
        paddingBottom: "calc(28px + var(--safe-bottom))",
      }}
    >
      {/* Top Bar */}
      <header className="flex min-h-[44px] items-center justify-between">
        <div className="flex items-center gap-2.5">
          {step > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Previous slide"
              className="flex h-11 w-11 -ml-2 items-center justify-center rounded-full text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-muted)] active:scale-95"
            >
              <ArrowLeft size={20} />
            </button>
          ) : (
            <SubRadarLogo size={36} />
          )}
          <span className="text-lg font-bold tracking-tight">SubRadar</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[var(--color-text-secondary)] tabular-nums">
            {step + 1} / {SLIDES.length}
          </span>
          {!isLast && (
            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[44px] rounded-full px-2.5 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors active:opacity-70"
            >
              Skip
            </button>
          )}
        </div>
      </header>

      {/* Slide Visual Showcase (mirrors live SubRadar UI) */}
      <div
        key={`visual-${step}`}
        className={`${animClass} my-5 flex flex-1 flex-col items-center justify-center`}
      >
        {step === 0 && (
          <div className="w-full max-w-[340px] space-y-2.5" aria-hidden="true">
            {/* Period & chart pills outside card — matches live Home screen */}
            <div className="flex items-center justify-between px-0.5">
              <div className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-0.5 text-[11px] font-semibold">
                <span className="rounded-full bg-[var(--color-surface)] px-3 py-1 text-[var(--color-text)] shadow-sm">
                  Monthly
                </span>
                <span className="px-3 py-1 text-[var(--color-text-secondary)]">Yearly</span>
              </div>
              <div className="inline-flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-0.5">
                <span className="flex h-6 w-7 items-center justify-center rounded-full bg-[var(--color-surface)] text-[var(--color-accent)] shadow-sm">
                  <BarChart3 size={12.5} />
                </span>
                <span className="flex h-6 w-7 items-center justify-center rounded-full text-[var(--color-text-secondary)]">
                  <PieChart size={12.5} />
                </span>
              </div>
            </div>

            {/* Editorial Surface Hero Card preview */}
            <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4.5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                  Monthly spending
                </p>
                <span className="rounded-full bg-[var(--color-trial-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-trial-text)]">
                  1 trial ending
                </span>
              </div>
              <p className="mt-2 text-[34px] font-bold leading-none tracking-tight text-[var(--color-text)] tabular-nums">
                $45.97
              </p>

              {/* Segmented bar */}
              <div className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                {PREVIEW_BAR_ITEMS.map((item, idx) => (
                  <span
                    key={item.name}
                    className="h-full border-r-2 border-[var(--color-surface)] last:border-r-0"
                    style={{ width: `${item.percent}%`, backgroundColor: barColors[idx] }}
                  />
                ))}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
                {PREVIEW_BAR_ITEMS.map((item, idx) => (
                  <span
                    key={item.name}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)]"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: barColors[idx] }}
                    />
                    <span className="font-medium text-[var(--color-text)]">{item.name}</span>
                    <span className="tabular-nums">{item.percent}%</span>
                  </span>
                ))}
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-3">
                <div>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">Yearly</p>
                  <p className="text-xs font-semibold tabular-nums">$551.64</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">Active</p>
                  <p className="text-xs font-semibold tabular-nums">3 plans</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">Next</p>
                  <p className="text-xs font-semibold">Dec 24</p>
                </div>
              </div>
            </div>

            {/* Grouped plan list preview */}
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-3 px-3.5 py-2.5">
                <ServiceAvatar name="Google One" logoData="preset:google-one" size="sm" status="active" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">Google One</p>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">Monthly</p>
                </div>
                <p className="text-[13px] font-bold tabular-nums">$19.99</p>
                <ChevronRight size={14} className="text-[var(--color-text-secondary)] opacity-60" />
              </div>
              <div className="flex items-center gap-3 px-3.5 py-2.5">
                <ServiceAvatar name="Spotify" logoData="preset:spotify" size="sm" status="active" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold">Spotify</p>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">Monthly</p>
                </div>
                <p className="text-[13px] font-bold tabular-nums">$13.99</p>
                <ChevronRight size={14} className="text-[var(--color-text-secondary)] opacity-60" />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="w-full max-w-[340px] space-y-3" aria-hidden="true">
            {/* Ending Soon hairline card */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-trial)]">
                Ending Soon
              </p>
              <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
                <div className="flex items-center gap-3 px-4 py-3.5">
                  <ServiceAvatar name="YouTube Premium" logoData="preset:youtube" size="md" status="trial" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">YouTube Premium</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[var(--color-trial)] tabular-nums">
                      <Clock size={12} />
                      $13.99 after · 18h left
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[var(--color-danger-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-danger)]">
                    Cancel
                  </span>
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <ServiceAvatar name="iCloud+" logoData="preset:icloud" size="md" status="trial" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">iCloud+</p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--color-trial-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--color-trial-text)]">
                      Trial · 3d left
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[var(--color-text-secondary)] tabular-nums">
                    $2.99
                  </span>
                </div>
              </div>
            </div>

            {/* Real Alert Timing picker card */}
            <div className="space-y-3 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text)]">
                  <Bell size={15} className="text-[var(--color-accent)]" />
                  Remind me before it charges
                </span>
                <span className="h-5 w-9 rounded-full bg-[var(--color-accent)] p-0.5">
                  <span className="block h-4 w-4 translate-x-4 rounded-full bg-white shadow-sm" />
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["Same day", "1 day", "3 days", "1 week", "Custom"].map((label) => {
                  const selected = label === "3 days";
                  return (
                    <span
                      key={label}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                        selected
                          ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                          : "bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="w-full max-w-[340px] space-y-2.5" aria-hidden="true">
            {/* Real Manual | Paste Email segmented control */}
            <div className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1 text-xs font-semibold">
              <div className="py-2 text-center text-[var(--color-text-secondary)]">
                Manual
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-surface)] py-2 text-[var(--color-text)] shadow-sm">
                <Mail size={13.5} className="text-[var(--color-accent)]" />
                Paste Email
              </div>
            </div>

            {/* Receipt snippet card */}
            <div className="rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Receipt email
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--color-text)]">
                &ldquo;Thanks for trying Netflix! Your plan renews Dec 21 at $10.99/mo.&rdquo;
              </p>
            </div>

            {/* Auto-fill pill connector */}
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-fab)]">
                <Sparkles size={13} />
                Auto-filled
              </span>
            </div>

            {/* Filled result preview with real Netflix icon + verified link */}
            <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-3 px-4 py-3.5">
                <ServiceAvatar name="Netflix" logoData="preset:netflix" size="md" status="active" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Netflix</p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    Monthly · Renews Dec 21
                  </p>
                </div>
                <p className="text-sm font-bold tabular-nums">$10.99</p>
              </div>
              <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <span className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <Link2 size={13} />
                  Cancel Link
                </span>
                <span className="truncate font-medium text-[var(--color-accent)]">
                  netflix.com/cancelplan
                </span>
              </div>
            </div>

            {/* Popular icon strip hint */}
            <div className="flex items-center justify-center gap-2 pt-1">
              {[
                { name: "Spotify", logoData: "preset:spotify" },
                { name: "Google One", logoData: "preset:google-one" },
                { name: "YouTube", logoData: "preset:youtube" },
                { name: "Claude", logoData: "preset:claude" },
                { name: "Discord", logoData: "preset:discord" },
              ].map((brand) => (
                <ServiceAvatar
                  key={brand.name}
                  name={brand.name}
                  logoData={brand.logoData}
                  size="sm"
                  status="active"
                />
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="w-full max-w-[340px] space-y-3">
            <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
              <div className="mb-4 flex flex-col items-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-success-soft)] text-[var(--color-success)]">
                  <ShieldCheck size={28} strokeWidth={1.9} aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-success)]">
                  Local-first privacy
                </p>
              </div>

              <div className="divide-y divide-[var(--color-border)]">
                <div className="flex min-h-[48px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span>On-device storage</span>
                  <Check size={18} className="shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                </div>
                <div className="flex min-h-[48px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span>Local backup &amp; restore</span>
                  <Check size={18} className="shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                </div>
                <div className="flex min-h-[48px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Palette size={16} className="shrink-0 text-[var(--color-text-secondary)]" aria-hidden="true" />
                    Themes &amp; currencies
                  </span>
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    8 themes
                  </span>
                </div>
                <div className="flex min-h-[52px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Bell size={16} className="shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                    Reminders
                  </span>
                  <ToggleSwitch
                    checked={remindersOn}
                    onChange={(next) => {
                      triggerHaptic();
                      setRemindersOn(next);
                    }}
                    label="Reminders"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Copy, Progress Dots & Actions */}
      <div className="space-y-5 text-center">
        <div key={`copy-${step}`} className="tour-text-enter px-1">
          <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[var(--color-text)]">
            {slide.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {slide.body}
          </p>
        </div>

        <div className="flex items-center justify-center gap-1" aria-label="Tour progress">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === step ? "step" : undefined}
              className="flex h-11 min-w-[28px] items-center justify-center px-1"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  idx === step
                    ? "w-7 bg-[var(--color-accent)]"
                    : "w-1.5 bg-[var(--color-border)]"
                }`}
              />
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex gap-2.5">
            {step > 0 && (
              <button
                type="button"
                onClick={handleBack}
                className="min-h-[52px] shrink-0 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 text-sm font-semibold text-[var(--color-text)] transition-all hover:bg-[var(--color-surface-muted)] active:scale-[0.98]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[52px] flex-1 rounded-[var(--radius-control)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)] transition-all hover:bg-[var(--color-accent-hover)] active:scale-[0.985]"
            >
              {isLast ? "Turn On Reminders & Start" : "Next"}
            </button>
          </div>

          {isLast && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic();
                onComplete(false);
              }}
              className="min-h-[44px] w-full text-sm font-medium text-[var(--color-text-secondary)] active:opacity-70"
            >
              Set up reminders later
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
