import { openUrl } from "@tauri-apps/plugin-opener";
import { isTauriRuntime } from "./commands";
import { validateHttpsUrl } from "../types/subscription";

/** Opens a validated https:// link using the OS default browser via Tauri opener. */
export async function openSafeHttpsUrl(url: string): Promise<void> {
  const error = validateHttpsUrl(url);
  if (error || !url.trim()) {
    throw new Error(error ?? "No link available for this plan.");
  }

  const safeUrl = url.trim();
  if (isTauriRuntime()) {
    await openUrl(safeUrl);
  } else {
    window.open(safeUrl, "_blank", "noopener,noreferrer");
  }
}
