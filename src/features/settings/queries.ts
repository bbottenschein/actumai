import "server-only";
import { asc, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { settings, staff } from "@/lib/db/schema";

/** Liest die Einstellungen; legt die einzige Zeile beim ersten Aufruf an. */
export async function getSettings() {
  const rows = await db.select().from(settings).limit(1);
  if (rows[0]) return rows[0];
  await db.insert(settings).values({ id: 1 }).onConflictDoNothing();
  const [created] = await db.select().from(settings).limit(1);
  return created;
}

export async function listStaff() {
  return db.select().from(staff).orderBy(asc(sql`lower(${staff.name})`));
}

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function aiDailyLimit() {
  const n = Number(process.env.AI_DAILY_LIMIT ?? 50);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 50;
}
