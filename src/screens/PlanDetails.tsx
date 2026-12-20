export function PlanDetails() {
  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <h1 className="text-2xl font-bold tracking-tight">Plan Details</h1>
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="text-sm text-[var(--color-text-secondary)]">
          Select a plan to view its next charge date, reminder, and cancel link.
        </p>
      </div>
    </section>
  );
}
