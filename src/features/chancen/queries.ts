import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { listStaff } from "@/features/settings/queries";
import { db } from "@/lib/db/client";
import {
  activities,
  cases,
  contracts,
  type FindingStatus,
  findingPositions,
  findings,
  mandate,
  rules,
  timeEntries,
} from "@/lib/db/schema";
import { compareRuleKeys } from "@/features/vertraege/queries";

export async function listFindings() {
  const rows = await db
    .select({ f: findings, c: cases, m: mandate })
    .from(findings)
    .innerJoin(cases, eq(cases.id, findings.caseId))
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .orderBy(desc(findings.createdAt));
  if (rows.length === 0) return [];

  const ids = rows.map((r) => r.f.id);
  const positions = await db
    .select({ findingId: findingPositions.findingId, grundlage: findingPositions.grundlage })
    .from(findingPositions)
    .where(inArray(findingPositions.findingId, ids));

  // Für wartende Funde ohne Positionen: welche Zeitregel wartet auf Zeit?
  const mandateIds = [...new Set(rows.map((r) => r.m.id))];
  const zeitRegeln = await db
    .select({ mandateId: contracts.mandateId, ruleKey: rules.ruleKey, kategorie: rules.kategorie })
    .from(rules)
    .innerJoin(contracts, eq(contracts.id, rules.contractId))
    .where(and(inArray(contracts.mandateId, mandateIds), eq(rules.typ, "zeit"), eq(rules.status, "bestaetigt")));

  return rows.map(({ f, c, m }) => {
    const keys = positions
      .filter((p) => p.findingId === f.id)
      .map((p) => /§ ([\w.]+)/.exec(p.grundlage)?.[1])
      .filter((k): k is string => Boolean(k));
    if (f.status === "wartet") {
      const z = zeitRegeln.find((r) => r.mandateId === m.id && r.kategorie === c.kategorie);
      if (z) keys.unshift(z.ruleKey);
    }
    return {
      ...f,
      freigegebenAmIso: f.freigegebenAm?.toISOString() ?? null,
      fall: c,
      mandat: m,
      regeln: [...new Set(keys)].sort(compareRuleKeys),
    };
  });
}

export type FindingRow = Awaited<ReturnType<typeof listFindings>>[number];

export async function getFindingDetail(id: string) {
  const [row] = await db
    .select({ f: findings, c: cases, m: mandate })
    .from(findings)
    .innerJoin(cases, eq(cases.id, findings.caseId))
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .where(eq(findings.id, id))
    .limit(1);
  if (!row) return null;
  const { f, c, m } = row;

  const [positions, acts, zeiten, staff] = await Promise.all([
    db
      .select({ p: findingPositions, r: rules, vertrag: contracts })
      .from(findingPositions)
      .leftJoin(rules, eq(rules.id, findingPositions.ruleId))
      .leftJoin(contracts, eq(contracts.id, rules.contractId))
      .where(eq(findingPositions.findingId, id))
      .orderBy(asc(findingPositions.referenz)),
    db
      .select()
      .from(activities)
      .where(and(eq(activities.caseId, c.id), inArray(activities.zuordnungSicherheit, ["sicher", "pruefen"])))
      .orderBy(asc(activities.zeitpunkt)),
    db.select().from(timeEntries).where(eq(timeEntries.caseId, c.id)).orderBy(asc(timeEntries.person)),
    listStaff(),
  ]);

  // Vertragsbezug: Klauseln der Positionen, bei wartenden Funden auch die Zeitregel.
  const ruleIds = new Set(positions.map((p) => p.r?.id).filter(Boolean));
  const vertraege = await db.select().from(contracts).where(eq(contracts.mandateId, m.id));
  const alleRegeln = vertraege.length
    ? await db
        .select()
        .from(rules)
        .where(and(inArray(rules.contractId, vertraege.map((v) => v.id)), eq(rules.status, "bestaetigt")))
    : [];
  const klauseln = alleRegeln
    .filter((r) => ruleIds.has(r.id) || (f.status === "wartet" && r.typ === "zeit" && r.kategorie === c.kategorie))
    .sort((a, b) => compareRuleKeys(a.ruleKey, b.ruleKey))
    .map((r) => ({ ...r, vertrag: vertraege.find((v) => v.id === r.contractId)! }));

  return { fund: f, fall: c, mandat: m, positions, belege: acts, zeiten, staff, klauseln };
}

export type FindingDetail = NonNullable<Awaited<ReturnType<typeof getFindingDetail>>>;

/** Erstes Öffnen der Prüfungsseite: „Neu“ → „In Prüfung“ (PLAN F15). */
export async function markOpened(id: string, status: FindingStatus): Promise<boolean> {
  if (status !== "neu") return false;
  const updated = await db
    .update(findings)
    .set({ status: "in_pruefung", geoeffnetAm: new Date() })
    .where(and(eq(findings.id, id), eq(findings.status, "neu")))
    .returning({ id: findings.id });
  return updated.length > 0;
}

export async function listMandateFilter() {
  return db.select({ id: mandate.id, wegName: mandate.wegName }).from(mandate).orderBy(asc(mandate.wegName));
}
