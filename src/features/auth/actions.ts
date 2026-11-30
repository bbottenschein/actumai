"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { FormState } from "@/features/ui/form-message";
import { demoPassword } from "@/lib/env";
import { safeEqual, safeNextPath, SESSION_COOKIE, SESSION_MAX_AGE, sessionToken } from "@/lib/auth/token";

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const expected = demoPassword();
  if (!password || !safeEqual(password, expected)) {
    // Kleine Bremse gegen Durchprobieren.
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Das Passwort stimmt nicht." };
  }
  (await cookies()).set(SESSION_COOKIE, await sessionToken(expected), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
