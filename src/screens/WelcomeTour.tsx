import { useState } from "react";

const TOUR_STEPS = [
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
    body: "No bank login needed. Everything stays on this device, with optional backup when you want it.",
  },
] as const;

interface WelcomeTourProps {
  onFinish: () => void;
}

export function WelcomeTour({ onFinish }: WelcomeTourProps) {
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  return (
    <section className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-between px-6 py-8">
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight">SubRadar</span>
        {!isLast && (
          <button
            type="button"
            onClick={onFinish}
            className="text-sm font-medium text-[var(--color-text-secondary)]"
          >
            Skip
          </button>
        )}
      </div>

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center shadow-[var(--shadow-card)]">
        <h1 className="text-2xl font-bold tracking-tight">{current.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {current.body}
        </p>

        <div className="mt-6 flex items-center justify-center gap-2" aria-label="Tour progress">
          {TOUR_STEPS.map((_, index) => (
            <span
              key={index}
              className={`h-1.5 rounded-full transition-all ${
                index === step
                  ? "w-6 bg-[var(--color-accent)]"
                  : "w-1.5 bg-[var(--color-border)]"
              }`}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => (isLast ? onFinish() : setStep((prev) => prev + 1))}
        className="w-full rounded-[var(--radius-control)] bg-[var(--color-accent)] py-3.5 text-sm font-semibold text-[var(--color-accent-contrast)]"
      >
        {isLast ? "Turn On Reminders & Start" : "Next"}
      </button>
    </section>
  );
}
