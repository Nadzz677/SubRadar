import { type TouchEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, Check, Clock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { SubRadarLogo } from "../components/SubRadarLogo";
import { ServiceAvatar } from "../components/ServiceAvatar";
import { ToggleSwitch } from "../components/ToggleSwitch";

interface WelcomeTourProps {
  onComplete: (enableReminders: boolean) => void;
  onRequestExit?: () => void;
}

const SLIDES = [
  {
    title: "Every plan in one calm place",
    body: "Keep track of what you pay for each month. No spreadsheets, no surprises.",
  },
  {
    title: "Catch free trials before they charge",
    body: "Pick how early you want a nudge: 1 day, 2 days, a week, or your own schedule.",
  },
  {
    title: "Add a plan in seconds",
    body: "Type it in with a logo photo, or paste a receipt email and let SubRadar fill in the details.",
  },
  {
    title: "Private on your phone",
    body: "No bank login needed. Everything stays on this device, with optional Google backup if you want sync.",
  },
] as const;

const SWIPE_THRESHOLD_PX = 48;

export function WelcomeTour({ onComplete, onRequestExit }: WelcomeTourProps) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"next" | "back">("next");
  const [remindersOn, setRemindersOn] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const isLast = step === SLIDES.length - 1;
  const slide = SLIDES[step];

  const goToStep = (target: number) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, target));
    if (clamped === step) return;
    setDirection(clamped > step ? "next" : "back");
    setStep(clamped);
  };

  const handleNext = () => {
    if (isLast) {
      onComplete(remindersOn);
    } else {
      setDirection("next");
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setDirection("back");
      setStep((prev) => prev - 1);
    } else {
      onRequestExit?.();
    }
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
      setDirection("next");
      setStep((prev) => prev + 1);
    } else if (deltaX >= SWIPE_THRESHOLD_PX && step > 0) {
      setDirection("back");
      setStep((prev) => prev - 1);
    }
  };

  const animClass = direction === "next" ? "tour-enter-next" : "tour-enter-back";

  return (
    <section
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-x-hidden px-6 pb-8"
      style={{
        paddingTop: "calc(20px + var(--safe-top))",
        paddingBottom: "calc(28px + var(--safe-bottom))",
      }}
    >
      <header className="flex min-h-[44px] items-center justify-between">
        <div className="flex items-center gap-2">
          {step > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Previous slide"
              className="flex h-11 w-11 -ml-2 items-center justify-center rounded-full text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-muted)]"
            >
              <ArrowLeft size={20} />
            </button>
          ) : (
            <SubRadarLogo size={36} />
          )}
          <span className="text-lg font-bold tracking-tight">SubRadar</span>
        </div>
        {!isLast && (
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="min-h-[44px] px-2 text-sm font-medium text-[var(--color-text-secondary)]"
          >
            Skip
          </button>
        )}
      </header>

      <div
        key={`visual-${step}`}
        className={`${animClass} my-6 flex flex-1 flex-col items-center justify-center`}
      >
        {step === 0 && (
          <div className="tour-float relative flex w-full max-w-[320px] flex-col items-center py-6">
            <div
              className="absolute inset-x-4 top-2 h-48 rounded-full bg-[var(--color-accent-soft)] opacity-70"
              aria-hidden="true"
            />
            <div className="relative w-full -rotate-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                Monthly spending
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight">$48.97</p>
              <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                $587.64 / yr · 5 active plans
              </p>
            </div>
            <div className="relative -mt-3 flex w-full items-center justify-between gap-2">
              <div className="flex -rotate-2 items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 shadow-[var(--shadow-card)]">
                <ServiceAvatar name="Spotify" size="sm" status="active" />
                <span className="text-xs font-semibold">Spotify · $11.99</span>
              </div>
              <div className="flex rotate-2 items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 shadow-[var(--shadow-card)]">
                <ServiceAvatar name="iCloud+" size="sm" status="active" />
                <span className="text-xs font-semibold">iCloud+ · $0.99</span>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="tour-float relative flex w-full max-w-[320px] flex-col items-center gap-4 py-6">
            <div
              className="absolute inset-x-6 top-0 h-52 rounded-full bg-[var(--color-trial-soft)] opacity-80"
              aria-hidden="true"
            />
            <div className="relative flex w-full -rotate-1 items-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-trial-soft)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
              <ServiceAvatar name="Music App" size="md" status="trial" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">Music App Trial</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--color-trial-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-trial-text)]">
                  <Clock size={11} />
                  Trial · 18h left
                </span>
              </div>
              <span className="rounded-full bg-[var(--color-danger-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--color-danger)]">
                Cancel
              </span>
            </div>

            <div className="relative flex rotate-1 items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 shadow-[var(--shadow-card)]">
              <Bell size={16} className="text-[var(--color-accent)]" />
              <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                1 day
              </span>
              <span className="rounded-full bg-[var(--color-accent)] px-3 py-1 text-xs font-semibold text-[var(--color-accent-contrast)]">
                2 days
              </span>
              <span className="rounded-full bg-[var(--color-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)]">
                1 week
              </span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="tour-float relative flex w-full max-w-[320px] flex-col items-center gap-3 py-4">
            <div className="grid w-full grid-cols-2 rounded-[var(--radius-control)] bg-[var(--color-surface-muted)] p-1 text-xs font-semibold">
              <div className="py-2 text-center text-[var(--color-text-secondary)]">
                Manual
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--color-surface)] py-2 text-[var(--color-accent)] shadow-sm">
                <Mail size={14} />
                Paste Email
              </div>
            </div>

            <div className="w-full -rotate-1 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Receipt email
              </p>
              <p className="mt-1.5 text-sm leading-snug text-[var(--color-text)]">
                &ldquo;Thanks for trying Netflix! Renews Dec 21 at $10.99/mo.&rdquo;
              </p>
            </div>

            <div className="z-10 -my-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-fab)]">
              <Sparkles size={13} />
              Auto-filled
            </div>

            <div className="flex w-full rotate-1 items-center gap-3 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)]">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-danger-soft)] text-sm font-bold text-[var(--color-danger)]">
                N
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Netflix</p>
                <p className="text-xs text-[var(--color-text-secondary)]">Renews Dec 21</p>
              </div>
              <span className="text-sm font-bold">$10.99</span>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="tour-float w-full max-w-[320px] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="mb-4 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)]">
                <ShieldCheck size={28} strokeWidth={1.9} />
              </div>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              <div className="flex items-center justify-between py-3.5 text-sm font-medium">
                <span>On-device storage</span>
                <Check size={18} className="text-[var(--color-success)]" />
              </div>
              <div className="flex items-center justify-between py-3.5 text-sm font-medium">
                <span>Google Drive backup</span>
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Optional
                </span>
              </div>
              <div className="flex items-center justify-between py-3.5 text-sm font-medium">
                <span className="flex items-center gap-2">
                  <Bell size={16} className="text-[var(--color-accent)]" />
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
        )}
      </div>

      <div className="space-y-5 text-center">
        <div key={`copy-${step}`} className="tour-text-enter">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">
            {slide.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {slide.body}
          </p>
        </div>

        <div className="flex items-center justify-center gap-1.5" aria-label="Tour progress">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => goToStep(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              aria-current={idx === step ? "step" : undefined}
              className="flex h-8 items-center justify-center px-1"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  idx === step
                    ? "w-6 bg-[var(--color-accent)]"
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
                className="min-h-[50px] shrink-0 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 text-sm font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--color-surface-muted)]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[50px] flex-1 rounded-[var(--radius-control)] bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-contrast)] shadow-[var(--shadow-card)] transition-colors hover:bg-[var(--color-accent-hover)]"
            >
              {isLast ? "Turn On Reminders & Start" : "Next"}
            </button>
          </div>

          {isLast && (
            <button
              type="button"
              onClick={() => onComplete(false)}
              className="min-h-[44px] w-full text-sm font-medium text-[var(--color-text-secondary)]"
            >
              Set up reminders later
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
