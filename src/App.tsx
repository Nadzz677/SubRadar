import { useCallback, useEffect, useRef, useState } from "react";
import { BottomNav } from "./components/BottomNav";
import { ExitConfirmModal } from "./components/ExitConfirmModal";
import {
  advancePlanCycle as invokeAdvancePlanCycle,
  clearAlertHistory as invokeClearAlertHistory,
  deletePlan as invokeDeletePlan,
  dismissAlert as invokeDismissAlert,
  exportBackup as invokeExportBackup,
  getAlertHistory,
  getPlans,
  getSettings,
  importBackup as invokeImportBackup,
  importBackupJson as invokeImportBackupJson,
  isTauriRuntime,
  markCanceled as invokeMarkCanceled,
  parseReceiptEmail as invokeParseReceiptEmail,
  resumePlan as invokeResumePlan,
  updateSettings as invokeUpdateSettings,
  upsertPlan as invokeUpsertPlan,
} from "./lib/commands";
import {
  downloadBackupFromGoogleDrive,
  EMPTY_GOOGLE_STATUS,
  readGoogleAuthStatus,
  signInWithGoogle,
  signOutFromGoogle,
  uploadBackupToGoogleDrive,
  type GoogleAuthStatus,
} from "./lib/googleDrive";
import { consumeModalBack } from "./lib/backStack";
import { syncSystemBars, triggerHaptic } from "./lib/native";
import {
  cancelReminderForPlan,
  checkNotificationPermissionGranted,
  ensureNotificationPermission,
  ensureReminderChannel,
  rescheduleAllReminders,
  scheduleReminderForPlan,
} from "./lib/notifications";
import { AddPlan } from "./screens/AddPlan";
import { Alerts } from "./screens/Alerts";
import { Home } from "./screens/Home";
import { MyPlans } from "./screens/MyPlans";
import { PlanDetails } from "./screens/PlanDetails";
import { Settings } from "./screens/Settings";
import { WelcomeTour } from "./screens/WelcomeTour";
import {
  addDaysToIsoDate,
  advanceDateByCycle,
  advanceDateToUpcoming,
  daysUntilDate,
  DEFAULT_SETTINGS,
  formatShortDate,
  getThemeOption,
  resolveThemeAttribute,
  todayIsoLocal,
  type AlertHistoryEntry,
  type AppRoute,
  type AppSettings,
  type BackupPayload,
  type Currency,
  type ParsedReceiptDraft,
  type Plan,
  type UpsertPlanInput,
} from "./types/subscription";

function fallbackParseReceipt(rawText: string): ParsedReceiptDraft {
  const lower = rawText.toLowerCase();
  const warnings: string[] = [];
  const priceMatch = rawText.match(/(RM|MYR|S\$|SGD|A\$|AUD|C\$|CAD|€|£|¥|₩|₹|Rp|₱|฿|\$)\s*(\d+(?:\.\d{1,2})?)/i);
  let priceCents: number | null = null;
  let currency: Currency | null = null;
  if (priceMatch) {
    const marker = priceMatch[1].toUpperCase();
    const map: Record<string, Currency> = {
      RM: "MYR",
      MYR: "MYR",
      S$: "SGD",
      SGD: "SGD",
      A$: "AUD",
      AUD: "AUD",
      C$: "CAD",
      CAD: "CAD",
      "€": "EUR",
      "£": "GBP",
      "¥": "JPY",
      "₩": "KRW",
      "₹": "INR",
      RP: "IDR",
      "₱": "PHP",
      "฿": "THB",
      $: "USD",
    };
    currency = map[marker] ?? "USD";
    const [whole, frac = ""] = priceMatch[2].split(".");
    priceCents = Number.parseInt(whole, 10) * 100 + Number.parseInt(frac.padEnd(2, "0"), 10);
  }
  const services = ["Netflix", "Spotify", "iCloud+", "ChatGPT", "YouTube Premium"];
  const name = services.find((svc) => lower.includes(svc.toLowerCase())) ?? null;
  const billingCycle = /yr|year|annual/.test(lower) ? "yearly" : /mo|month/.test(lower) ? "monthly" : null;
  const status = /trial|trying/.test(lower) ? "trial" : "active";
  if (!name && priceCents === null) {
    warnings.push("We couldn't find many details — please fill them in below.");
  }
  return {
    name,
    priceCents,
    currency,
    billingCycle,
    nextChargeDate: addDaysToIsoDate(todayIsoLocal(), 1),
    status,
    warnings,
  };
}

export function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [alertHistory, setAlertHistory] = useState<AlertHistoryEntry[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [googleStatus, setGoogleStatus] = useState<GoogleAuthStatus>(() =>
    readGoogleAuthStatus()
  );
  const [notifPermGranted, setNotifPermGranted] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const lastThemeRef = useRef(settings.theme);
  const googleSignedInRef = useRef(googleStatus.signedIn);
  googleSignedInRef.current = googleStatus.signedIn;
  const autoSyncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, []);

  const scheduleGoogleAutoSync = useCallback(() => {
    if (!googleSignedInRef.current || !isTauriRuntime()) return;
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = window.setTimeout(() => {
      autoSyncTimerRef.current = null;
      if (!googleSignedInRef.current) return;
      void (async () => {
        try {
          const payload = await invokeExportBackup();
          const nextStatus = await uploadBackupToGoogleDrive(JSON.stringify(payload));
          setGoogleStatus(nextStatus);
        } catch {
          // Silent background sync: keep local changes safe if offline.
        }
      })();
    }, 1200);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Smooth transition when changing themes (including System auto mode).
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const applyTheme = (animate: boolean) => {
      const root = document.documentElement;
      const resolved = resolveThemeAttribute(settings.theme, media?.matches ?? false);
      if (animate) {
        root.classList.add("theme-transitioning");
      }
      root.dataset.theme = resolved;
      const meta = document.querySelector('meta[name="theme-color"]');
      const option = getThemeOption(resolved);
      if (meta) {
        meta.setAttribute("content", option.swatchBg);
      }
      syncSystemBars(option.group === "light");
      if (animate) {
        return window.setTimeout(() => {
          root.classList.remove("theme-transitioning");
        }, 360);
      }
      return undefined;
    };

    const changed = lastThemeRef.current !== settings.theme;
    lastThemeRef.current = settings.theme;
    const timer = applyTheme(changed);

    const onSystemChange = () => {
      if (settings.theme === "system") {
        applyTheme(true);
      }
    };
    media?.addEventListener?.("change", onSystemChange);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      media?.removeEventListener?.("change", onSystemChange);
    };
  }, [settings.theme]);

  // Intercept Android Back button: close open modals first, then navigate, then exit confirm.
  useEffect(() => {
    if (route === "welcome") return;
    const handleBack = () => {
      if (consumeModalBack()) {
        return;
      }
      if (showExitConfirm) {
        setShowExitConfirm(false);
        return;
      }
      if (route === "details") {
        setRoute("plans");
      } else if (route === "add") {
        setEditingPlan(null);
        setRoute(selectedPlanId ? "details" : "home");
      } else if (route === "plans" || route === "alerts" || route === "settings") {
        setRoute("home");
      } else {
        setShowExitConfirm(true);
      }
    };
    window.addEventListener("subradar-back", handleBack);
    return () => window.removeEventListener("subradar-back", handleBack);
  }, [route, selectedPlanId, showExitConfirm]);

  const handleExitApp = () => {
    setShowExitConfirm(false);
    if (window.SubRadarAndroid?.exitApp) {
      window.SubRadarAndroid.exitApp();
    } else {
      window.close();
    }
  };

  const reloadAll = useCallback(async () => {
    if (!isTauriRuntime()) return;
    try {
      const [loadedSettings, loadedPlans, loadedAlerts] = await Promise.all([
        getSettings(),
        getPlans(),
        getAlertHistory(),
      ]);
      setSettings(loadedSettings);
      setPlans(loadedPlans);
      setAlertHistory(loadedAlerts);
      if (!loadedSettings.onboardingCompleted) {
        setRoute("welcome");
      }
      await ensureReminderChannel();
      setNotifPermGranted(await checkNotificationPermissionGranted());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not load your saved plans.");
    }
  }, [showToast]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const handleNavigate = (nextRoute: AppRoute) => {
    triggerHaptic();
    if (nextRoute === "add") {
      setEditingPlan(null);
    }
    setRoute(nextRoute);
  };

  const handleSelectPlan = (planId: string) => {
    setSelectedPlanId(planId);
    setRoute("details");
  };

  const handleCompleteOnboarding = async (enableReminders: boolean) => {
    if (enableReminders) {
      await ensureReminderChannel();
      await ensureNotificationPermission();
    }
    const nextSettings: AppSettings = {
      ...settings,
      remindersEnabled: enableReminders,
      onboardingCompleted: true,
    };
    setSettings(nextSettings);
    if (isTauriRuntime()) {
      try {
        const saved = await invokeUpdateSettings(nextSettings);
        setSettings(saved);
      } catch {
        showToast("Could not save reminder preference.");
      }
    }
    setRoute("home");
  };

  const handleSavePlan = async (input: UpsertPlanInput) => {
    let saved: Plan;
    if (isTauriRuntime()) {
      saved = await invokeUpsertPlan(input);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await scheduleReminderForPlan(saved, settings);
    } else {
      const now = new Date().toISOString();
      const id = input.id ?? `plan-${Date.now()}`;
      saved = {
        id,
        name: input.name,
        priceCents: input.priceCents,
        currency: input.currency,
        billingCycle: input.billingCycle,
        status: input.status,
        nextChargeDate: input.nextChargeDate,
        reminderOffsetDays: input.reminderOffsetDays,
        reminderEnabled: input.status === "canceled" ? false : input.reminderEnabled,
        cancelUrl: input.cancelUrl ?? null,
        logoData: input.logoData ?? null,
        notes: input.notes ?? "",
        createdAt: now,
        updatedAt: now,
      };
      setPlans((prev) => {
        const rest = prev.filter((p) => p.id !== saved.id);
        return [...rest, saved];
      });
    }

    setEditingPlan(null);
    setSelectedPlanId(saved.id);
    setRoute("details");
    showToast(input.id ? "Plan updated." : "Plan saved.");
    scheduleGoogleAutoSync();
  };

  const handleMarkCanceled = async (plan: Plan) => {
    if (isTauriRuntime()) {
      await invokeMarkCanceled(plan.id);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await cancelReminderForPlan(plan.id);
    } else {
      setPlans((prev) =>
        prev.map((p) =>
          p.id === plan.id ? { ...p, status: "canceled", reminderEnabled: false } : p
        )
      );
    }
    showToast(`${plan.name} marked as canceled.`);
    scheduleGoogleAutoSync();
  };

  const handleAdvanceCycle = async (plan: Plan) => {
    let updated: Plan;
    if (isTauriRuntime()) {
      updated = await invokeAdvancePlanCycle(plan.id);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await scheduleReminderForPlan(updated, settings);
    } else {
      const stepped = advanceDateByCycle(plan.nextChargeDate, plan.billingCycle);
      const nextDate = advanceDateToUpcoming(stepped, plan.billingCycle);
      updated = { ...plan, nextChargeDate: nextDate, updatedAt: new Date().toISOString() };
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
    }
    showToast(`Next charge moved to ${formatShortDate(updated.nextChargeDate)}.`);
    scheduleGoogleAutoSync();
  };

  const handleResumePlan = async (plan: Plan) => {
    let updated: Plan;
    if (isTauriRuntime()) {
      updated = await invokeResumePlan(plan.id);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await scheduleReminderForPlan(updated, settings);
    } else {
      const nextDate = advanceDateToUpcoming(plan.nextChargeDate, plan.billingCycle);
      updated = {
        ...plan,
        status: "active",
        reminderEnabled: true,
        nextChargeDate: nextDate,
        updatedAt: new Date().toISOString(),
      };
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? updated : p)));
    }
    showToast(`${plan.name} resumed.`);
    scheduleGoogleAutoSync();
  };

  const handleDeletePlan = async (plan: Plan) => {
    if (isTauriRuntime()) {
      await invokeDeletePlan(plan.id);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await cancelReminderForPlan(plan.id);
    } else {
      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
    }
    setSelectedPlanId(null);
    setRoute("plans");
    showToast(`${plan.name} removed.`);
    scheduleGoogleAutoSync();
  };

  const handleTogglePlanReminder = async (plan: Plan, enabled: boolean) => {
    const input: UpsertPlanInput = {
      id: plan.id,
      name: plan.name,
      priceCents: plan.priceCents,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      status: plan.status,
      nextChargeDate: plan.nextChargeDate,
      reminderOffsetDays: plan.reminderOffsetDays,
      reminderEnabled: enabled,
      cancelUrl: plan.cancelUrl,
      logoData: plan.logoData,
      notes: plan.notes,
    };
    if (isTauriRuntime()) {
      const saved = await invokeUpsertPlan(input);
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await scheduleReminderForPlan(saved, settings);
    } else {
      setPlans((prev) =>
        prev.map((p) => (p.id === plan.id ? { ...p, reminderEnabled: enabled } : p))
      );
    }
    scheduleGoogleAutoSync();
  };

  const handleParseEmail = async (rawText: string): Promise<ParsedReceiptDraft> => {
    if (isTauriRuntime()) {
      return invokeParseReceiptEmail(rawText);
    }
    return fallbackParseReceipt(rawText);
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    triggerHaptic();
    const turnedOnReminders =
      (!settings.remindersEnabled && next.remindersEnabled) ||
      (!settings.watchEndingTrials && next.watchEndingTrials);
    setSettings(next);
    if (isTauriRuntime()) {
      if (turnedOnReminders) {
        await ensureReminderChannel();
        const granted = await ensureNotificationPermission();
        setNotifPermGranted(granted);
      } else if (next.remindersEnabled) {
        setNotifPermGranted(await checkNotificationPermissionGranted());
      }
      const saved = await invokeUpdateSettings(next);
      setSettings(saved);
      await rescheduleAllReminders(plans, saved);
    }
    scheduleGoogleAutoSync();
  };

  const handleRequestNotificationPermission = async (): Promise<boolean> => {
    await ensureReminderChannel();
    const granted = await ensureNotificationPermission();
    setNotifPermGranted(granted);
    if (granted) {
      await rescheduleAllReminders(plans, settings);
      showToast("Reminders enabled.");
    }
    return granted;
  };

  const handleRolloverPastPlans = async (pastPlans: Plan[]) => {
    for (const plan of pastPlans) {
      if (isTauriRuntime()) {
        const updated = await invokeAdvancePlanCycle(plan.id);
        await scheduleReminderForPlan(updated, settings);
      } else {
        const stepped = advanceDateByCycle(plan.nextChargeDate, plan.billingCycle);
        const nextDate = advanceDateToUpcoming(stepped, plan.billingCycle);
        setPlans((prev) =>
          prev.map((p) =>
            p.id === plan.id ? { ...p, nextChargeDate: nextDate, updatedAt: new Date().toISOString() } : p
          )
        );
      }
    }
    if (isTauriRuntime()) {
      const [nextPlans, nextAlerts] = await Promise.all([getPlans(), getAlertHistory()]);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
    }
    showToast(
      pastPlans.length === 1
        ? "Renewal date updated."
        : `${pastPlans.length} renewal dates updated.`
    );
    scheduleGoogleAutoSync();
  };

  const handleDismissAlert = async (alertId: string) => {
    if (isTauriRuntime()) {
      await invokeDismissAlert(alertId);
      setAlertHistory(await getAlertHistory());
    } else {
      setAlertHistory((prev) =>
        prev.map((entry) =>
          entry.id === alertId ? { ...entry, status: "dismissed" } : entry
        )
      );
    }
  };

  const handleClearAlertHistory = async () => {
    if (isTauriRuntime()) {
      await invokeClearAlertHistory();
      setAlertHistory(await getAlertHistory());
    } else {
      setAlertHistory((prev) =>
        prev.filter((entry) => entry.status === "scheduled")
      );
    }
    showToast("Alert history cleared.");
  };

  const handleExportBackup = async (): Promise<BackupPayload> => {
    if (isTauriRuntime()) {
      return invokeExportBackup();
    }
    return {
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      settings,
      plans,
      alertHistory,
    };
  };

  const handleImportBackup = async (payload: BackupPayload) => {
    if (isTauriRuntime()) {
      await invokeImportBackup(payload);
      const [nextSettings, nextPlans, nextAlerts] = await Promise.all([
        getSettings(),
        getPlans(),
        getAlertHistory(),
      ]);
      setSettings(nextSettings);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await rescheduleAllReminders(nextPlans, nextSettings);
    } else {
      setSettings(payload.settings);
      setPlans(payload.plans);
      setAlertHistory(payload.alertHistory ?? []);
    }
  };

  const handleImportBackupJson = async (rawJson: string) => {
    if (isTauriRuntime()) {
      await invokeImportBackupJson(rawJson);
      const [nextSettings, nextPlans, nextAlerts] = await Promise.all([
        getSettings(),
        getPlans(),
        getAlertHistory(),
      ]);
      setSettings(nextSettings);
      setPlans(nextPlans);
      setAlertHistory(nextAlerts);
      await rescheduleAllReminders(nextPlans, nextSettings);
    } else {
      const parsed: unknown = JSON.parse(rawJson);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("schemaVersion" in parsed) ||
        !("plans" in parsed) ||
        !Array.isArray((parsed as BackupPayload).plans)
      ) {
        throw new Error("That file does not look like a SubRadar backup.");
      }
      await handleImportBackup(parsed as BackupPayload);
    }
  };

  const handleGoogleSignIn = async () => {
    const status = await signInWithGoogle();
    setGoogleStatus(status);
  };

  const handleGoogleSyncNow = async () => {
    const payload = await handleExportBackup();
    const status = await uploadBackupToGoogleDrive(JSON.stringify(payload));
    setGoogleStatus(status);
  };

  const handleGoogleRestore = async () => {
    const { backupJson, status } = await downloadBackupFromGoogleDrive();
    await handleImportBackupJson(backupJson);
    setGoogleStatus(status);
  };

  const handleGoogleSignOut = async () => {
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
      autoSyncTimerRef.current = null;
    }
    const status = await signOutFromGoogle();
    setGoogleStatus(status ?? EMPTY_GOOGLE_STATUS);
  };

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? null;
  const pendingAlertCount = !settings.remindersEnabled
    ? 0
    : plans.filter((plan) => {
        if (plan.status === "canceled" || !plan.reminderEnabled) return false;
        if (plan.status === "trial" && !settings.watchEndingTrials) return false;
        const daysUntilCharge = daysUntilDate(plan.nextChargeDate);
        if (daysUntilCharge < 0) return false;
        const scheduled = alertHistory.find(
          (entry) => entry.planId === plan.id && entry.status === "scheduled"
        );
        const latest = alertHistory.find((entry) => entry.planId === plan.id);
        if (!scheduled && latest?.status === "dismissed") return false;
        const alertDate = addDaysToIsoDate(plan.nextChargeDate, -plan.reminderOffsetDays);
        const daysUntilAlert = daysUntilDate(alertDate);
        return daysUntilCharge <= 2 || daysUntilAlert <= 3;
      }).length;

  if (route === "welcome") {
    return (
      <main className="min-h-screen bg-transparent text-[var(--color-text)]">
        <WelcomeTour
          onComplete={(enable) => void handleCompleteOnboarding(enable)}
          onRequestExit={() => setShowExitConfirm(true)}
        />
        <ExitConfirmModal
          open={showExitConfirm}
          onStay={() => setShowExitConfirm(false)}
          onExit={handleExitApp}
        />
      </main>
    );
  }

  return (
    <div
      className="min-h-screen bg-transparent text-[var(--color-text)]"
      style={{
        paddingTop: "var(--safe-top)",
        paddingBottom: "calc(var(--nav-height) + 34px + var(--safe-bottom))",
      }}
    >
      <main key={route} className="screen-enter">
        {route === "home" && (
          <Home
            plans={plans}
            settings={settings}
            onSelectPlan={handleSelectPlan}
            onCancelPlan={(plan) => void handleMarkCanceled(plan)}
            onAddPlan={() => handleNavigate("add")}
            onViewAllPlans={() => handleNavigate("plans")}
            onOpenSettings={() => handleNavigate("settings")}
            onRolloverPastPlans={handleRolloverPastPlans}
          />
        )}
        {route === "plans" && (
          <MyPlans plans={plans} onSelectPlan={handleSelectPlan} />
        )}
        {route === "add" && (
          <AddPlan
            key={editingPlan?.id ?? "new"}
            settings={settings}
            editingPlan={editingPlan}
            onSave={handleSavePlan}
            onParseEmail={handleParseEmail}
            onCancel={() => {
              setEditingPlan(null);
              setRoute(selectedPlanId ? "details" : "plans");
            }}
          />
        )}
        {route === "details" && selectedPlan && (
          <PlanDetails
            plan={selectedPlan}
            onBack={() => setRoute("plans")}
            onEdit={(plan) => {
              setEditingPlan(plan);
              setRoute("add");
            }}
            onMarkCanceled={handleMarkCanceled}
            onAdvanceCycle={handleAdvanceCycle}
            onResumePlan={handleResumePlan}
            onDelete={handleDeletePlan}
            onToggleReminder={handleTogglePlanReminder}
          />
        )}
        {route === "details" && !selectedPlan && (
          <MyPlans plans={plans} onSelectPlan={handleSelectPlan} />
        )}
        {route === "alerts" && (
          <Alerts
            plans={plans}
            alertHistory={alertHistory}
            settings={settings}
            onSelectPlan={handleSelectPlan}
            onDismissAlert={handleDismissAlert}
            onClearHistory={handleClearAlertHistory}
          />
        )}
        {route === "settings" && (
          <Settings
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onReplayTour={() => setRoute("welcome")}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onImportBackupJson={handleImportBackupJson}
            notificationPermissionGranted={notifPermGranted}
            onRequestNotificationPermission={handleRequestNotificationPermission}
            googleStatus={googleStatus}
            onGoogleSignIn={handleGoogleSignIn}
            onGoogleSyncNow={handleGoogleSyncNow}
            onGoogleRestore={handleGoogleRestore}
            onGoogleSignOut={handleGoogleSignOut}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4"
          style={{ bottom: "calc(var(--nav-height) + 24px + var(--safe-bottom))" }}
        >
          <div className="rounded-full bg-[var(--color-text)] px-4 py-2 text-xs font-semibold text-[var(--color-bg)] shadow-lg">
            {toast}
          </div>
        </div>
      )}

      <BottomNav
        activeRoute={route}
        onNavigate={handleNavigate}
        pendingAlertCount={pendingAlertCount}
      />

      <ExitConfirmModal
        open={showExitConfirm}
        onStay={() => setShowExitConfirm(false)}
        onExit={handleExitApp}
      />
    </div>
  );
}

export default App;
