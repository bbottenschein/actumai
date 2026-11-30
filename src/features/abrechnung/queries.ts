import "server-only";
import { asc, desc, eq, inArray, isNull, and } from "drizzle-orm";
import { FREIGEGEBEN } from "@/features/chancen/logic";
import { db } from "@/lib/db/client";
import { cases, exports, findingPositions, findings, invoiceLines, mandate, rules } from "@/lib/db/schema";
import type { ExportPosition } from "@/lib/engine/export";

/** Freigegebene, noch nicht exportierte Positionen – genau das, was der nächste Export enthält. */
export async function pendingExportPositions(tx: Pick<typeof db, "select"> = db): Promise<(ExportPosition & { id: string; findingId: string })[]> {
  const rows = await tx
    .select({ p: findingPositions, c: cases, m: mandate, ruleKey: rules.ruleKey })
    .from(findingPositions)
    .innerJoin(findings, eq(findings.id, findingPositions.findingId))
    .innerJoin(cases, eq(cases.id, findings.caseId))
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .leftJoin(rules, eq(rules.id, findingPositions.ruleId))
    .where(and(eq(findings.status, "freigegeben"), isNull(findingPositions.exportId)))
    .orderBy(asc(findingPositions.referenz));
  return rows.map(({ p, c, m, ruleKey }) => ({
    id: p.id,
    findingId: p.findingId,
    referenz: p.referenz,
    mandat: `${m.objektId} ${m.wegName}`,
    vorgang: c.id,
    bezeichnung: p.bezeichnung,
    ruleKey: ruleKey ?? (/§ ([\w.]+)/.exec(p.grundlage)?.[1] ?? ""),
    mengeMilli: p.mengeMilli,
    satzCent: p.satzCent,
    betragCent: p.betragCent,
    exportId: p.exportId,
  }));
}

export async function getAbrechnung() {
  const [rows, exps, pending] = await Promise.all([
    db
      .select({ f: findings, c: cases, m: mandate })
      .from(findings)
      .innerJoin(cases, eq(cases.id, findings.caseId))
      .innerJoin(mandate, eq(mandate.id, cases.mandateId))
      .where(inArray(findings.status, FREIGEGEBEN))
      .orderBy(desc(findings.freigegebenAm)),
    db.select({ id: exports.id, erstelltAm: exports.erstelltAm }).from(exports).orderBy(desc(exports.id)),
    pendingExportPositions(),
  ]);
  const ids = rows.map((r) => r.f.id);
  const exportOf = ids.length
    ? await db
        .select({ findingId: findingPositions.findingId, exportId: findingPositions.exportId })
        .from(findingPositions)
        .where(inArray(findingPositions.findingId, ids))
    : [];
  const exportDatum = new Map(exps.map((e) => [e.id, e.erstelltAm]));
  return {
    funde: rows.map(({ f, c, m }) => {
      const exportId = exportOf.find((e) => e.findingId === f.id && e.exportId !== null)?.exportId ?? null;
      return { ...f, fall: c, mandat: m, exportId, exportAm: exportId ? (exportDatum.get(exportId) ?? null) : null };
    }),
    exporte: await Promise.all(
      exps.map(async (e) => {
        const pos = await db
          .select({ findingId: findingPositions.findingId, betragCent: findingPositions.betragCent })
          .from(findingPositions)
          .where(eq(findingPositions.exportId, e.id));
        return {
          ...e,
          positionen: pos.length,
          summeCent: pos.reduce((s, p) => s + p.betragCent, 0),
          funde: [...new Set(pos.map((p) => p.findingId))],
        };
      }),
    ),
    pending,
  };
}

export async function listInvoices() {
  return db
    .select({ i: invoiceLines, wegName: mandate.wegName, objektId: mandate.objektId })
    .from(invoiceLines)
    .innerJoin(mandate, eq(mandate.id, invoiceLines.mandateId))
    .orderBy(desc(invoiceLines.datum), asc(invoiceLines.rechnungsnr));
}
