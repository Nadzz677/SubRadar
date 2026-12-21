import "./native";

export interface GoogleAuthStatus {
  signedIn: boolean;
  email: string | null;
  lastSyncedAt: string | null;
}

export const EMPTY_GOOGLE_STATUS: GoogleAuthStatus = {
  signedIn: false,
  email: null,
  lastSyncedAt: null,
};

interface NativeAuthEventDetail {
  ok: boolean;
  error: string | null;
  status: GoogleAuthStatus;
}

interface NativeSyncEventDetail {
  requestId: string;
  ok: boolean;
  error: string | null;
  data: string | null;
  status: GoogleAuthStatus;
}

let requestSeq = 1;
function nextRequestId(): string {
  requestSeq += 1;
  return `req-${Date.now()}-${requestSeq}`;
}

export function getConfiguredGoogleClientId(): string {
  const raw = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  return typeof raw === "string" ? raw.trim() : "";
}

export function isGoogleDriveConfigured(): boolean {
  return getConfiguredGoogleClientId().length > 0;
}

export function isNativeGoogleBridgeAvailable(): boolean {
  return Boolean(window.SubRadarAndroid?.getGoogleAuthStatus);
}

export function readGoogleAuthStatus(): GoogleAuthStatus {
  const raw = window.SubRadarAndroid?.getGoogleAuthStatus?.();
  if (!raw) return EMPTY_GOOGLE_STATUS;
  try {
    const parsed = JSON.parse(raw) as Partial<GoogleAuthStatus>;
    return {
      signedIn: Boolean(parsed.signedIn),
      email: typeof parsed.email === "string" ? parsed.email : null,
      lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : null,
    };
  } catch {
    return EMPTY_GOOGLE_STATUS;
  }
}

export function signInWithGoogle(): Promise<GoogleAuthStatus> {
  const clientId = getConfiguredGoogleClientId();
  if (!clientId) {
    return Promise.reject(
      new Error(
        "Google Drive backup is not set up in this build yet. You can still use local Backup and Restore below."
      )
    );
  }
  if (!window.SubRadarAndroid?.startGoogleSignIn) {
    return Promise.reject(
      new Error("Google sign-in is available on the Android app. Local backup works anytime.")
    );
  }

  return new Promise<GoogleAuthStatus>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener("subradar-google-auth", onEvent as EventListener);
      reject(new Error("Sign-in timed out. Please try again."));
    }, 120_000);

    const onEvent = (event: CustomEvent<NativeAuthEventDetail>) => {
      window.clearTimeout(timeout);
      window.removeEventListener("subradar-google-auth", onEvent as EventListener);
      const detail = event.detail;
      if (detail?.ok) {
        resolve(detail.status ?? readGoogleAuthStatus());
      } else {
        reject(new Error(detail?.error ?? "Google sign-in could not be completed."));
      }
    };

    window.addEventListener("subradar-google-auth", onEvent as EventListener);
    window.SubRadarAndroid?.startGoogleSignIn?.(clientId);
  });
}

function runNativeSyncCommand(
  invokeNative: (requestId: string) => void
): Promise<NativeSyncEventDetail> {
  return new Promise<NativeSyncEventDetail>((resolve, reject) => {
    const requestId = nextRequestId();
    const timeout = window.setTimeout(() => {
      window.removeEventListener("subradar-google-sync", onEvent as EventListener);
      reject(new Error("Google Drive request timed out. Please try again."));
    }, 45_000);

    const onEvent = (event: CustomEvent<NativeSyncEventDetail>) => {
      const detail = event.detail;
      if (!detail || detail.requestId !== requestId) return;
      window.clearTimeout(timeout);
      window.removeEventListener("subradar-google-sync", onEvent as EventListener);
      if (detail.ok) {
        resolve(detail);
      } else {
        reject(new Error(detail.error ?? "Google Drive sync failed."));
      }
    };

    window.addEventListener("subradar-google-sync", onEvent as EventListener);
    invokeNative(requestId);
  });
}

export async function uploadBackupToGoogleDrive(backupJson: string): Promise<GoogleAuthStatus> {
  if (!window.SubRadarAndroid?.uploadDriveBackup) {
    throw new Error("Google Drive sync is available on the Android app.");
  }
  const result = await runNativeSyncCommand((reqId) => {
    window.SubRadarAndroid?.uploadDriveBackup?.(reqId, backupJson);
  });
  return result.status ?? readGoogleAuthStatus();
}

export async function downloadBackupFromGoogleDrive(): Promise<{
  backupJson: string;
  status: GoogleAuthStatus;
}> {
  if (!window.SubRadarAndroid?.downloadDriveBackup) {
    throw new Error("Google Drive restore is available on the Android app.");
  }
  const result = await runNativeSyncCommand((reqId) => {
    window.SubRadarAndroid?.downloadDriveBackup?.(reqId);
  });
  if (!result.data) {
    throw new Error("No backup file was returned from Google Drive.");
  }
  return {
    backupJson: result.data,
    status: result.status ?? readGoogleAuthStatus(),
  };
}

export async function signOutFromGoogle(): Promise<GoogleAuthStatus> {
  if (!window.SubRadarAndroid?.signOutGoogle) {
    return EMPTY_GOOGLE_STATUS;
  }
  const result = await runNativeSyncCommand((reqId) => {
    window.SubRadarAndroid?.signOutGoogle?.(reqId);
  });
  return result.status ?? EMPTY_GOOGLE_STATUS;
}

export function formatLastSynced(iso: string | null): string {
  if (!iso) return "Not synced yet";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Synced recently";
  return `Last synced ${parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}, ${parsed.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}
