import "server-only";
import { eq, inArray, max, sql } from "drizzle-orm";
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
  settings,
  timeEntries,
} from "@/lib/db/schema";
import { berlinDate } from "@/lib/date";
import { evaluateCase } from "@/lib/engine/evaluate";
import type { EngineInput, FrozenPosition } from "@/lib/engine/types";
import { OPEN_STATUSES, planFinding } from "./plan";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Nächste freie Fund-Nummer (CH-…), übersprungen werden schon vergebene (Beispieldaten). */
async function nextFindingId(tx: Tx): Promise<string> {
  for (;;) {
    const [row] = await tx
      .update(settings)
      .set({ naechsteFundNr: sql`${settings.naechsteFundNr} + 1` })
      .where(eq(settings.id, 1))
      .returning({ nr: settings.naechsteFundNr });
    const id = `CH-${row.nr - 1}`;
    const taken = await tx.select({ id: findings.id }).from(findings).where(eq(findings.id, id)).limit(1);
    if (taken.length === 0) return id;
  }
}

/** Lädt alles, was die Rechenlogik für einen Vorgang braucht. */
export async function loadEngineInput(caseId: string, tx: Tx | typeof db = db) {
  const [fall] = await tx
    .select({ c: cases, m: mandate })
    .from(cases)
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .where(eq(cases.id, caseId))
    .limit(1);
  if (!fall) return null;
  const mandateId = fall.c.mandateId;

  const cs = await tx.select().from(contracts).where(eq(contracts.mandateId, mandateId));
  const rs = cs.length ? await tx.select().from(rules).where(inArray(rules.contractId, cs.map((c) => c.id))) : [];
  const acts = await tx.select().from(activities).where(eq(activities.mandateId, mandateId));
  const times = await tx.select().from(timeEntries).where(eq(timeEntries.caseId, caseId));
  const invoices = await tx.select().from(invoiceLines).where(eq(invoiceLines.caseRef, caseId));
  const [{ stand }] = await tx.select({ stand: max(invoiceLines.createdAt) }).from(invoiceLines);
  const existing = await tx.select().from(findings).where(eq(findings.caseId, caseId));
  const positions = existing.length
    ? await tx
        .select({ p: findingPositions, typ: rules.typ, kategorie: rules.kategorie, ruleKey: rules.ruleKey })
        .from(findingPositions)
        .leftJoin(rules, eq(rules.id, findingPositions.ruleId))
        .where(inArray(findingPositions.findingId, existing.map((f) => f.id)))
    : [];

  const frozenIds = new Set(existing.filter((f) => !OPEN_STATUSES.includes(f.status)).map((f) => f.id));
  const frozen: FrozenPosition[] = positions
    .filter((x) => frozenIds.has(x.p.findingId))
    .map((x) => ({
      findingId: x.p.findingId,
      // Die Klausel-Nummer steht auch in der Referenz-Grundlage; die Regel kann gelöscht sein.
      ruleKey: x.ruleKey ?? (/§ ([\w.]+)/.exec(x.p.grundlage)?.[1] ?? ""),
      typ: x.typ ?? (x.p.einheit === "h" ? "zeit" : "pauschale"),
      kategorie: x.kategorie,
      activityId: x.p.activityId,
      exportId: x.p.exportId,
    }));

  // Von Hand verworfene wartende Funde: die Zeitregel gilt ebenfalls als erledigt.
  for (const f of existing) {
    if (f.status !== "verworfen" || !f.verworfenVon) continue;
    for (const r of f.regelVersionen ?? []) {
      if (r.typ === "zeit" && typeof r.ruleKey === "string") {
        frozen.push({ findingId: f.id, ruleKey: r.ruleKey, typ: "zeit", kategorie: fall.c.kategorie, activityId: null, exportId: null });
      }
    }
  }

  const input: EngineInput = {
    fall: {
      id: fall.c.id,
      mandateId,
      kategorie: fall.c.kategorie,
      mandatLabel: `${fall.m.wegName} (Objekt-ID ${fall.m.objektId})`,
    },
    contracts: cs.map((c) => ({ id: c.id, version: c.version, gueltigVon: c.gueltigVon, gueltigBis: c.gueltigBis })),
    rules: rs.map((r) => ({
      id: r.id,
      contractId: r.contractId,
      ruleKey: r.ruleKey,
      bezeichnung: r.bezeichnung,
      typ: r.typ,
      triggerMin: r.triggerMin,
      basis: r.basis,
      satzCent: r.satzCent,
      betragCent: r.betragCent,
      kategorie: r.kategorie,
      status: r.status,
      version: r.version,
    })),
    activities: acts.map((a) => ({
      id: a.id,
      quelle: a.quelle,
      datum: berlinDate(a.zeitpunkt),
      zeitpunkt: a.zeitpunkt.toISOString(),
      mandateId: a.mandateId,
      caseId: a.caseId,
      sicherheit: a.zuordnungSicherheit,
      flags: a.flags,
    })),
    timeEntries: times.map((t) => ({ person: t.person, minuten: t.minuten, kategorie: t.kategorie, erfasstAm: t.erfasstAm })),
    invoiceLines: invoices.map((i) => ({ rechnungsnr: i.rechnungsnr, datum: i.datum, caseRef: i.caseRef, ruleKey: i.ruleKey })),
    frozen,
    erpStand: stand ? berlinDate(stand) : null,
  };
  const positionCount = new Map<string, number>();
  for (const x of positions) positionCount.set(x.p.findingId, (positionCount.get(x.p.findingId) ?? 0) + 1);
  return {
    input,
    existing: existing.map((f) => ({
      id: f.id,
      status: f.status,
      positionen: positionCount.get(f.id) ?? 0,
      manuell: f.verworfenVon !== null,
    })),
  };
}

/** Rechnet einen Vorgang neu und speichert das Ergebnis (PLAN F10). */
export async function recomputeCase(caseId: string): Promise<void> {
  await db.transaction(async (tx) => {
    // Vorgang sperren, damit parallele Neuberechnungen sich nicht überholen.
    await tx.execute(sql`select id from cases where id = ${caseId} for update`);
    const loaded = await loadEngineInput(caseId, tx);
    if (!loaded) return;
    const plan = planFinding(loaded.existing, evaluateCase(loaded.input));
    if (plan.type === "nichts") return;
    if (plan.loeschen.length > 0) await tx.delete(findings).where(inArray(findings.id, plan.loeschen));
    if (plan.type === "loeschen") return;

    let id = plan.findingId;
    const values = {
      status: plan.status,
      wartegrund: plan.wartegrund,
      verwurfsgrund: plan.verwurfsgrund,
      summeCent: plan.summeCent,
      pruefschritte: plan.pruefschritte,
    };
    if (id) {
      await tx.update(findings).set(values).where(eq(findings.id, id));
      await tx.delete(findingPositions).where(eq(findingPositions.findingId, id));
    } else {
      id = await nextFindingId(tx);
      await tx.insert(findings).values({ id, caseId, ...values });
    }
    if (plan.positions.length > 0) {
      const findingId = id;
      await tx.insert(findingPositions).values(
        plan.positions.map((p, i) => ({
          findingId,
          referenz: `${findingId}-${i + 1}`,
          ruleId: p.ruleId,
          bezeichnung: p.bezeichnung,
          grundlage: p.grundlage,
          mengeMilli: p.mengeMilli,
          einheit: p.einheit,
          satzCent: p.satzCent,
          betragCent: p.betragCent,
          minuten: p.minuten,
          activityId: p.activityId,
        })),
      );
    }
  });
}

/** Alle Vorgänge eines Mandats neu rechnen (z. B. nach einer Regeländerung). */
export async function recomputeMandate(mandateId: string): Promise<void> {
  const rows = await db.select({ id: cases.id }).from(cases).where(eq(cases.mandateId, mandateId));
  for (const r of rows) await recomputeCase(r.id);
}

/** Mehrere Vorgänge (z. B. nach dem Zuordnen des Posteingangs). */
export async function recomputeCases(caseIds: Iterable<string>): Promise<void> {
  for (const id of new Set(caseIds)) await recomputeCase(id);
}

