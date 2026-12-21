declare global {
  interface Window {
    SubRadarAndroid?: {
      exitApp: () => void;
      setSystemBarTheme?: (isLight: boolean) => void;
      hapticTick?: () => void;
      getGoogleAuthStatus?: () => string;
      startGoogleSignIn?: (clientId: string) => void;
      uploadDriveBackup?: (requestId: string, backupJson: string) => void;
      downloadDriveBackup?: (requestId: string) => void;
      signOutGoogle?: (requestId: string) => void;
    };
  }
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
