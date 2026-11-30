import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { berlinDate } from "@/lib/date";
import { aiDailyLimit } from "./config";

/**
 * Zählt einen KI-Aufruf für heute (Europe/Berlin). Gibt false zurück, wenn das Tageslimit
 * erreicht ist. Atomar in einer Anweisung, damit parallele Aufrufe das Limit nicht überholen.
 */
let ohneLimit = false;

/** Nur für `npm run eval`: Messläufe zählen nicht gegen das Tageslimit der App. */
export function disableDailyLimitForEval() {
  ohneLimit = true;
}

export async function consumeAiCall(): Promise<boolean> {
  if (ohneLimit) return true;
  const today = berlinDate();
  const limit = aiDailyLimit();
  const rows = await db.execute(sql`
    update settings
       set ki_aufrufe_heute = case when ki_datum = ${today}::date then ki_aufrufe_heute + 1 else 1 end,
           ki_datum = ${today}::date
     where id = 1
       and (ki_datum is distinct from ${today}::date or ki_aufrufe_heute < ${limit})
     returning ki_aufrufe_heute
  `);
  return rows.length > 0;
}
