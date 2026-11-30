/**
 * Demo-Zugang: ein gemeinsames Passwort (DEMO_PASSWORD), kein echter Login.
 * Das Cookie enthält nicht das Passwort, sondern einen daraus abgeleiteten HMAC.
 * Wird DEMO_PASSWORD geändert, sind alle bestehenden Sitzungen ungültig.
 */
export const SESSION_COOKIE = "actum_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 Tage

const encoder = new TextEncoder();

export async function sessionToken(password: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode("actumai-demo-session-v1"));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Vergleich in konstanter Zeit (gegen Timing-Angriffe). */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isValidSession(cookieValue: string | undefined, password: string) {
  if (!cookieValue || !password) return false;
  return safeEqual(cookieValue, await sessionToken(password));
}

/** Nur interne Pfade als Rücksprungziel zulassen (kein Open Redirect). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
