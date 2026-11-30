import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, ne } from "drizzle-orm";
import { listStaff } from "@/features/settings/queries";
import { berlinDate } from "@/lib/date";
import { db } from "@/lib/db/client";
import {
  activities,
  cases,
  contracts,
  findingPositions,
  findings,
  invoiceLines,
  mandate,
  rules,
  timeEntries,
} from "@/lib/db/schema";
import { timelineFor } from "./timeline";

const withDatum = <T extends { zeitpunkt: Date }>(a: T) => ({
  ...a,
  datum: berlinDate(a.zeitpunkt),
  zeitpunktIso: a.zeitpunkt.toISOString(),
});

export async function listMandateOptions() {
  return db
    .select({ id: mandate.id, wegName: mandate.wegName, objektId: mandate.objektId })
    .from(mandate)
    .orderBy(asc(mandate.objektId));
}

export async function listCaseOptions() {
  return db
    .select({ id: cases.id, mandateId: cases.mandateId, titel: cases.titel })
    .from(cases)
    .orderBy(desc(cases.eroeffnetAm), desc(cases.id));
}

export async function listCases() {
  const rows = await db
    .select({ c: cases, wegName: mandate.wegName })
    .from(cases)
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .orderBy(desc(cases.eroeffnetAm), desc(cases.id));
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.c.id);
  const [acts, funde] = await Promise.all([
    db
      .select({ caseId: activities.caseId, sicherheit: activities.zuordnungSicherheit })
      .from(activities)
      .where(inArray(activities.caseId, ids)),
    db.select().from(findings).where(inArray(findings.caseId, ids)).orderBy(desc(findings.createdAt)),
  ]);
  return rows.map(({ c, wegName }) => ({
    ...c,
    wegName,
    aktivitaeten: acts.filter((a) => a.caseId === c.id && a.sicherheit !== "anderer_vorgang").length,
    zuPruefen: acts.filter((a) => a.caseId === c.id && a.sicherheit === "pruefen").length,
    fund: funde.find((f) => f.caseId === c.id) ?? null,
  }));
}

/** Posteingang: alles, was noch keinem Vorgang zugeordnet ist (offen). */
export async function getInbox() {
  const [rows, mandates, caseOptions, staff] = await Promise.all([
    db
      .select({ a: activities, wegName: mandate.wegName })
      .from(activities)
      .leftJoin(mandate, eq(mandate.id, activities.mandateId))
      .where(eq(activities.zuordnungSicherheit, "offen"))
      .orderBy(asc(activities.zeitpunkt)),
    listMandateOptions(),
    listCaseOptions(),
    listStaff(),
  ]);
  return {
    offen: rows.map(({ a, wegName }) => ({ ...withDatum(a), wegName })),
    mandates,
    caseOptions,
    staff,
  };
}

export async function countInbox(): Promise<number> {
  const rows = await db.select({ id: activities.id }).from(activities).where(eq(activities.zuordnungSicherheit, "offen"));
  return rows.length;
}

export async function getCaseDetail(caseId: string) {
  const [row] = await db
    .select({ c: cases, m: mandate })
    .from(cases)
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .where(eq(cases.id, caseId))
    .limit(1);
  if (!row) return null;
  const { c, m } = row;

  const [acts, caseOptions, times, staff, funde, cs, erp] = await Promise.all([
    db.select().from(activities).where(eq(activities.mandateId, m.id)),
    db
      .select({ id: cases.id, titel: cases.titel })
      .from(cases)
      .where(eq(cases.mandateId, m.id))
      .orderBy(desc(cases.eroeffnetAm)),
    db.select().from(timeEntries).where(eq(timeEntries.caseId, caseId)).orderBy(asc(timeEntries.person)),
    listStaff(),
    db.select().from(findings).where(eq(findings.caseId, caseId)).orderBy(desc(findings.createdAt)),
    db.select().from(contracts).where(eq(contracts.mandateId, m.id)),
    db.select().from(invoiceLines).where(eq(invoiceLines.caseRef, caseId)),
  ]);
  const rs = cs.length
    ? await db
        .select()
        .from(rules)
        .where(and(inArray(rules.contractId, cs.map((x) => x.id)), ne(rules.status, "gesperrt")))
    : [];
  const exportedZeit = funde.length
    ? await db
        .select({ exportId: findingPositions.exportId })
        .from(findingPositions)
        .where(
          and(
            inArray(findingPositions.findingId, funde.map((f) => f.id)),
            eq(findingPositions.einheit, "h"),
            isNotNull(findingPositions.exportId),
          ),
        )
        .limit(1)
    : [];

  const timeline = timelineFor(
    caseId,
    c.eroeffnetAm,
    acts.map((a) => ({ ...withDatum(a), sicherheit: a.zuordnungSicherheit })),
  );
  const zeitRegel = rs.find((r) => r.status === "bestaetigt" && r.typ === "zeit" && r.kategorie === c.kategorie) ?? null;
  const bestaetigt = rs.filter((r) => r.status === "bestaetigt").length;

  return {
    fall: c,
    mandat: m,
    timeline,
    caseOptions,
    zeiten: times,
    staff,
    funde,
    zeitRegel,
    regeln: { bestaetigt, gesamt: rs.length },
    zeitGesperrtDurchExport: exportedZeit[0]?.exportId ?? null,
    erpTreffer: erp,
  };
}

export type CaseDetail = NonNullable<Awaited<ReturnType<typeof getCaseDetail>>>;
export type TimelineItem = CaseDetail["timeline"][number]["erste"];
