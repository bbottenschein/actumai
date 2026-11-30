import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoPassword } from "@/lib/env";
import { isValidSession, SESSION_COOKIE } from "./token";

export async function hasSession(): Promise<boolean> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return isValidSession(value, demoPassword());
}

/**
 * Für Seiten und Server Actions. Der Proxy prüft nur vorab; jede Server Action ist ein
 * eigener öffentlicher Endpunkt und muss den Zugang selbst prüfen.
 */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect("/login");
}
