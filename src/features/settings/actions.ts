"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/ui/form-message";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { settings, staff } from "@/lib/db/schema";
import { loadBeispieldaten } from "@/lib/seed/beispieldaten";
import { resetEverything } from "@/lib/seed/reset";
import { getSettings } from "./queries";
import { RESET_WORD, staffSchema, verwaltungSchema } from "./validation";

const firstError = (issues: { message: string }[]) => issues[0]?.message ?? "Eingabe ungültig.";

export async function saveVerwaltung(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const parsed = verwaltungSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: firstError(parsed.error.issues) };
  await getSettings();
  await db.update(settings).set({ verwaltungName: parsed.data.name }).where(eq(settings.id, 1));
  revalidatePath("/", "layout");
  return { ok: "Gespeichert." };
}

export async function addStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const parsed = staffSchema.safeParse({ name: formData.get("name"), rolle: formData.get("rolle") ?? "" });
  if (!parsed.success) return { error: firstError(parsed.error.issues) };
  await db.insert(staff).values(parsed.data);
  revalidatePath("/", "layout");
  return { ok: `${parsed.data.name} angelegt.` };
}

export async function updateStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  const parsed = staffSchema.safeParse({ name: formData.get("name"), rolle: formData.get("rolle") ?? "" });
  if (!parsed.success) return { error: firstError(parsed.error.issues) };
  const updated = await db.update(staff).set(parsed.data).where(eq(staff.id, id)).returning({ id: staff.id });
  if (updated.length === 0) return { error: "Diese Person gibt es nicht mehr." };
  revalidatePath("/", "layout");
  return { ok: "Gespeichert." };
}

export async function deleteStaff(formData: FormData) {
  await requireSession();
  const id = String(formData.get("id") ?? "");
  await db.delete(staff).where(eq(staff.id, id));
  revalidatePath("/", "layout");
}

/** Setzt die App komplett auf leer zurück (alle Daten und Einstellungen). */
export async function resetAll(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== RESET_WORD) {
    return { error: `Zum Bestätigen bitte „${RESET_WORD}“ eintippen.` };
  }
  await resetEverything();
  revalidatePath("/", "layout");
  return { ok: "Alles gelöscht. ActumAI ist wieder leer." };
}

/** Beispieldaten aus dem Briefing laden (ersetzt alle Daten). */
export async function loadExampleData(): Promise<FormState> {
  await requireSession();
  await loadBeispieldaten();
  revalidatePath("/", "layout");
  return { ok: "Beispieldaten geladen: DonauHaus Verwaltung GmbH, 7 Mandate, Stichtag 29.11.2026." };
}
