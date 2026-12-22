declare global {
  interface Window {
    SubRadarAndroid?: {
      exitApp: () => void;
      setSystemBarTheme?: (isLight: boolean) => void;
      hapticTick?: () => void;
      saveBackupFile?: (requestId: string, fileName: string, content: string) => void;
      pickBackupFile?: (requestId: string) => void;
      getGoogleAuthStatus?: () => string;
      startGoogleSignIn?: (clientId: string) => void;
      uploadDriveBackup?: (requestId: string, backupJson: string) => void;
      downloadDriveBackup?: (requestId: string) => void;
      signOutGoogle?: (requestId: string) => void;
    };
  }
}

interface BackupSaveEventDetail {
  requestId: string;
  ok: boolean;
  canceled: boolean;
  error: string | null;
}

interface BackupPickEventDetail {
  requestId: string;
  ok: boolean;
  canceled: boolean;
  data: string | null;
  error: string | null;
}

/** Sync Android status bar & navigation bar icon luminance with the active in-app theme. */
export function syncSystemBars(isLightTheme: boolean): void {
  try {
    window.SubRadarAndroid?.setSystemBarTheme?.(isLightTheme);
  } catch {
    // Ignore when running outside the Android WebView bridge.
  }
}

/** Subtle native tactile tick on Android when tapping key controls. */
export function triggerHaptic(): void {
  try {
    window.SubRadarAndroid?.hapticTick?.();
  } catch {
    // Ignore when running outside the Android WebView bridge.
  }
}

/**
 * Saves a JSON backup file using Android's native Storage Access Framework (CreateDocument)
 * when running inside the Android app, or a standard browser download on desktop/web.
 * Returns "saved" | "canceled".
 */
export async function saveBackupFile(
  fileName: string,
  content: string
): Promise<"saved" | "canceled"> {
  if (window.SubRadarAndroid?.saveBackupFile) {
    const requestId = `backup-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    return new Promise<"saved" | "canceled">((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        window.removeEventListener("subradar-backup-save", onEvent as EventListener);
        reject(new Error("Saving backup timed out. Please try again."));
      }, 120_000);

      const onEvent = (event: CustomEvent<BackupSaveEventDetail>) => {
        const detail = event.detail;
        if (!detail || detail.requestId !== requestId) return;
        window.clearTimeout(timeout);
        window.removeEventListener("subradar-backup-save", onEvent as EventListener);
        if (detail.canceled) {
          resolve("canceled");
        } else if (detail.ok) {
          resolve("saved");
        } else {
          reject(new Error(detail.error ?? "Could not save backup file."));
        }
      };

      window.addEventListener("subradar-backup-save", onEvent as EventListener);
      window.SubRadarAndroid?.saveBackupFile?.(requestId, fileName, content);
    });
  }

  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return "saved";
}

export function hasNativeBackupPicker(): boolean {
  return Boolean(window.SubRadarAndroid?.pickBackupFile);
}

/**
 * Opens Android's native Storage Access Framework document picker (OpenDocument)
 * so .json backup files can be restored reliably on every Android device.
 */
export function pickNativeBackupFile(): Promise<{ canceled: boolean; content: string | null }> {
  if (!window.SubRadarAndroid?.pickBackupFile) {
    return Promise.reject(new Error("Native file picker is not available."));
  }
  const requestId = `restore-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener("subradar-backup-pick", onEvent as EventListener);
      reject(new Error("Reading backup timed out. Please try again."));
    }, 120_000);

    const onEvent = (event: CustomEvent<BackupPickEventDetail>) => {
      const detail = event.detail;
      if (!detail || detail.requestId !== requestId) return;
      window.clearTimeout(timeout);
      window.removeEventListener("subradar-backup-pick", onEvent as EventListener);
      if (detail.canceled) {
        resolve({ canceled: true, content: null });
      } else if (detail.ok && typeof detail.data === "string") {
        resolve({ canceled: false, content: detail.data });
      } else {
        reject(new Error(detail.error ?? "Could not read that backup file."));
      }
    };

    window.addEventListener("subradar-backup-pick", onEvent as EventListener);
    window.SubRadarAndroid?.pickBackupFile?.(requestId);
  });
}
