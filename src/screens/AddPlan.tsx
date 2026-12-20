import { useState } from "react";

type AddTab = "manual" | "email";

export function AddPlan() {
  const [tab, setTab] = useState<AddTab>("manual");

  return (
    <section className="mx-auto max-w-md space-y-4 px-4 pt-6">
      <h1 className="text-2xl font-bold tracking-tight">Add a Plan</h1>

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
          className={`rounded-xl py-2 text-sm font-medium transition-colors ${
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
          className={`rounded-xl py-2 text-sm font-medium transition-colors ${
            tab === "email"
              ? "bg-[var(--color-surface)] text-[var(--color-text)] shadow-sm"
              : "text-[var(--color-text-secondary)]"
          }`}
        >
          Paste Email
        </button>
      </div>

      <div className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]">
        <p className="text-sm text-[var(--color-text-secondary)]">
          {tab === "manual"
            ? "Enter the service name, price, charge date, and reminder timing."
            : "Paste a receipt email and SubRadar will help fill in the details."}
        </p>
      </div>
    </section>
  );
}
