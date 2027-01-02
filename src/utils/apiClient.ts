/**
 * Detects whether the app is running inside a standalone Capacitor native shell
 * (Android/iOS APK), where relative `/api/*` requests fall through to `index.html`
 * instead of reaching a backend Express server.
 */
export function isCapacitorNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof cap?.isNativePlatform === "function") {
    return Boolean(cap.isNativePlatform());
  }
  return false;
}

/**
 * Safely parses JSON from a `fetch` response without throwing cryptic
 * `Unexpected token '<', "<!doctype "... is not valid JSON` errors when an
 * offline APK serves its SPA fallback HTML for missing `/api/*` routes.
 */
export async function safeParseJsonResponse<T>(
  res: Response,
  fallbackMessage: string,
): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.toLowerCase().includes("application/json")) {
    return (await res.json()) as T;
  }
  const raw = await res.text();
  const trimmed = raw.trimStart();
  if (trimmed.startsWith("<")) {
    throw new Error(fallbackMessage);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(fallbackMessage);
  }
}
