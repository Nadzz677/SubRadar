export function MyPlans() {
  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <h1 className="text-2xl font-bold tracking-tight">My Plans</h1>
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="text-sm text-[var(--color-text-secondary)]">
          Your trials, active plans, and canceled plans will appear here.
        </p>
      </div>
    </section>
  );
}
