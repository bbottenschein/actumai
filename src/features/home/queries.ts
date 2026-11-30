import "server-only";
import { count, eq, inArray, ne } from "drizzle-orm";
import { getSettings } from "@/features/settings/queries";
import { db } from "@/lib/db/client";
import { activities, exports, findings, mandate, rules, staff, timeEntries } from "@/lib/db/schema";
import type { Counts } from "./steps";

export async function getCounts(): Promise<Counts> {
  const n = async (q: Promise<{ n: number }[]>) => (await q)[0]?.n ?? 0;
  const [s, staffN, mandateN, regelnN, aktN, zugeordnetN, zeitN, freigegebenN, exportN] = await Promise.all([
    getSettings(),
    n(db.select({ n: count() }).from(staff)),
    n(db.select({ n: count() }).from(mandate)),
    n(db.select({ n: count() }).from(rules).where(eq(rules.status, "bestaetigt"))),
    n(db.select({ n: count() }).from(activities)),
    n(db.select({ n: count() }).from(activities).where(ne(activities.zuordnungSicherheit, "offen"))),
    n(db.select({ n: count() }).from(timeEntries)),
    n(
      db
        .select({ n: count() })
        .from(findings)
        .where(inArray(findings.status, ["freigegeben", "exportiert", "rechnung_gestellt", "bezahlt"])),
    ),
    n(db.select({ n: count() }).from(exports)),
  ]);
  return {
    verwaltungName: s.verwaltungName,
    staff: staffN,
    mandate: mandateN,
    bestaetigteRegeln: regelnN,
    aktivitaeten: aktN,
    zugeordnet: zugeordnetN,
    zeiteintraege: zeitN,
    freigegeben: freigegebenN,
    exporte: exportN,
  };
}
