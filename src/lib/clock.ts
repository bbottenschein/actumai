import "server-only";
import { db } from "@/lib/db/client";
import { settings } from "@/lib/db/schema";
import { berlinDate, berlinLocalToDate, dateToBerlinLocal } from "./date";

/**
 * „Heute“ der App (PLAN E10): mit Beispieldaten der Stichtag 29.11.2026, sonst das echte
 * Datum in Berlin. So passen Kennzahlen wie „diesen Monat“ zu den Entwürfen.
 */
export async function appToday(): Promise<string> {
  const [s] = await db.select({ stichtag: settings.stichtag }).from(settings).limit(1);
  return s?.stichtag ?? berlinDate();
}

/** Jetzt – am Stichtag mit der echten Uhrzeit, sonst einfach jetzt. */
export async function appNow(): Promise<Date> {
  const today = await appToday();
  const now = new Date();
  if (today === berlinDate(now)) return now;
  return berlinLocalToDate(`${today}T${dateToBerlinLocal(now).slice(11, 16)}`) ?? now;
}
