export function Home() {
  return (
    <section className="mx-auto max-w-md space-y-5 px-4 pt-6">
      <header className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-lg font-extrabold text-[var(--color-accent)]">
          S
        </div>
        <h1 className="text-xl font-bold tracking-tight">SubRadar</h1>
      </header>

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="text-sm text-[var(--color-text-secondary)]">Monthly spending</p>
        <p className="mt-1 text-4xl font-bold tracking-tight">$0.00</p>
        <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
          Add your first plan to see upcoming charges and ending trials.
        </p>
      </div>
    </section>
  );
}
