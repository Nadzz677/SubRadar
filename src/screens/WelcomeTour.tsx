import { type TouchEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Mail,
  Plus,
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
    body: "Pick how early you want a nudge: 1 day, 2 days, a week, or your own schedule.",
  },
  {
    title: "Add a plan in seconds",
    body: "Pick a popular icon or paste a receipt email and let SubRadar fill in the details.",
  },
  {
    title: "Private on your phone",
    body: "No bank login needed. Everything stays on this device, with optional backup anytime.",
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

      {/* Lively layered visual showcase with soft circular backdrop orbs */}
      <div
        key={`visual-${step}`}
        className={`${animClass} my-6 flex flex-1 flex-col items-center justify-center`}
      >
        {step === 0 && (
          <div
            className="tour-float relative flex w-full max-w-[330px] flex-col items-center py-8"
            aria-hidden="true"
          >
            {/* Layered soft circular backdrop orbs */}
            <div className="absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-surface-muted)] opacity-80" />
            <div className="absolute right-3 top-6 h-32 w-32 rounded-full bg-[var(--color-accent-soft)] opacity-80" />

            {/* Gently tilted main spending card */}
            <div className="relative w-[92%] -rotate-2 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-nav)]">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                Monthly spending
              </p>
              <p className="mt-1 text-[38px] font-bold leading-none tracking-tight text-[var(--color-text)] tabular-nums">
                $45.97
              </p>
              <p className="mt-2 text-xs text-[var(--color-text-secondary)] tabular-nums">
                $551.64 / yr · 3 active plans
              </p>
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                {PREVIEW_BAR_ITEMS.map((item, idx) => (
                  <span
                    key={item.name}
                    className="h-full border-r-2 border-[var(--color-surface)] last:border-r-0"
                    style={{ width: `${item.percent}%`, backgroundColor: barColors[idx] }}
                  />
                ))}
              </div>
            </div>

            {/* Overlapping floating plan pills */}
            <div className="relative z-10 -mt-3.5 flex w-full items-start justify-between gap-2 px-1">
              <div className="flex -rotate-3 items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 shadow-[var(--shadow-nav)]">
                <ServiceAvatar name="Spotify" logoData="preset:spotify" size="sm" status="active" />
                <span className="text-xs font-semibold whitespace-nowrap tabular-nums">
                  Spotify · $13.99
                </span>
              </div>
              <div className="mt-3 flex rotate-2 items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 shadow-[var(--shadow-nav)]">
                <ServiceAvatar name="Google One" logoData="preset:google-one" size="sm" status="active" />
                <span className="text-xs font-semibold whitespace-nowrap tabular-nums">
                  Google · $19.99
                </span>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div
            className="tour-float relative flex w-full max-w-[330px] flex-col items-center gap-6 py-8"
            aria-hidden="true"
          >
            {/* Soft warm amber circular orb */}
            <div className="absolute left-1/2 top-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-trial-soft)] opacity-85" />

            {/* Tilted trial alert card */}
            <div className="relative flex w-full -rotate-1 items-center gap-3 rounded-[22px] border border-[var(--color-trial-soft)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]">
              <ServiceAvatar name="YouTube Premium" logoData="preset:youtube" size="md" status="trial" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-bold">YouTube Trial</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--color-trial-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-trial-text)]">
                  <Clock size={11} />
                  Trial · 18h left
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-[var(--color-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--color-danger)]">
                Cancel
              </span>
            </div>

            {/* Tilted reminder timing pill */}
            <div className="relative flex rotate-2 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 shadow-[var(--shadow-nav)]">
              <Bell size={16} className="mr-0.5 text-[var(--color-accent)]" />
              <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                1 day
              </span>
              <span className="rounded-full bg-[var(--color-accent)] px-3 py-1 text-xs font-semibold text-[var(--color-accent-contrast)] shadow-sm">
                2 days
              </span>
              <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                1 week
              </span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div
            className="tour-float relative flex w-full max-w-[330px] flex-col items-center gap-3 py-5"
            aria-hidden="true"
          >
            {/* Soft cool circular orb */}
            <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-accent-soft)] opacity-85" />

            {/* Segmented control pill */}
            <div className="relative grid w-[84%] grid-cols-2 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-1 text-xs font-semibold shadow-sm">
              <div className="py-2 text-center text-[var(--color-text-secondary)]">
                Manual
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-surface)] py-2 text-[var(--color-accent)] shadow-sm">
                <Mail size={13.5} />
                Paste Email
              </div>
            </div>

            {/* Tilted receipt email card */}
            <div className="relative w-[96%] rotate-1 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Receipt email
              </p>
              <p className="mt-1.5 text-[13.5px] leading-snug text-[var(--color-text)]">
                &ldquo;Thanks for trying Netflix! Renews Dec 21 at $10.99/mo.&rdquo;
              </p>
            </div>

            {/* Overlapping Auto-filled connector pill */}
            <div className="relative z-10 -my-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-fab)]">
              <Sparkles size={13.5} />
              Auto-filled
            </div>

            {/* Tilted filled plan card with overlapping + badge */}
            <div className="relative flex w-full -rotate-1 items-center gap-3 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-nav)]">
              <div className="relative shrink-0">
                <ServiceAvatar name="Netflix" logoData="preset:netflix" size="md" status="active" />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-accent)] text-white">
                  <Plus size={11} strokeWidth={3} />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold">Netflix</p>
                <p className="text-xs text-[var(--color-text-secondary)]">Renews Dec 21</p>
              </div>
              <span className="text-[15px] font-bold tabular-nums">$10.99</span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="tour-float relative flex w-full max-w-[330px] flex-col items-center py-6">
            {/* Soft green circular orb */}
            <div
              className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-success-soft)] opacity-85"
              aria-hidden="true"
            />

            <div className="relative w-full -rotate-1 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-nav)]">
              <div className="mb-4 flex justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)]">
                  <ShieldCheck size={28} strokeWidth={2} aria-hidden="true" />
                </div>
              </div>
              <div className="divide-y divide-[var(--color-border)]">
                <div className="flex min-h-[46px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span>On-device storage</span>
                  <Check size={18} className="shrink-0 text-[var(--color-success)]" aria-hidden="true" />
                </div>
                <div className="flex min-h-[46px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span>Google Drive backup</span>
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    Optional
                  </span>
                </div>
                <div className="flex min-h-[50px] items-center justify-between gap-3 py-2 text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Bell size={16} className="shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
                    Reminders
                  </span>
                  <ToggleSwitch
                    checked={remindersOn}
                    onChange={setRemindersOn}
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
