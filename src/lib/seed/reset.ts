import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { DATA_TABLES, settings } from "@/lib/db/schema";

/** Setzt die App komplett auf leer zurück (alle Daten und Einstellungen, Zähler auf Anfang). */
export async function resetEverything(): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.execute(sql.raw(`truncate table ${DATA_TABLES.join(", ")} restart identity cascade`));
    await tx.delete(settings);
    await tx.insert(settings).values({ id: 1 });
  });
}
