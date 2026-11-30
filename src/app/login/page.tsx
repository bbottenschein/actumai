import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/login-form";
import { safeNextPath } from "@/lib/auth/token";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-nav px-4">
      <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-lg sm:p-8">
        <p className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <span aria-hidden className="inline-block h-7 w-1.5 rounded-sm bg-accent" />
          ActumAI
        </p>
        <p className="mt-2 mb-6 text-sm text-muted">
          Prototyp mit fiktiven Daten. Bitte das Demo-Passwort eingeben.
        </p>
        <LoginForm next={safeNextPath(typeof next === "string" ? next : undefined)} />
      </div>
    </main>
  );
}
