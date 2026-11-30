"use server";

import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/features/ui/form-message";
import { requireSession } from "@/lib/auth/session";
import { appNow } from "@/lib/clock";
import { formatDate } from "@/lib/date";
import { db } from "@/lib/db/client";
import { cases, exports, findingPositions, findings, invoiceLines, mandate } from "@/lib/db/schema";
import { planExport } from "@/lib/engine/export";
import { recomputeCases } from "@/lib/findings/recompute";
import { parseErpCsv, parseGermanDate } from "@/lib/import/erp-csv";
import { parseEuroToCent } from "@/lib/money-input";
import { naechsterSchritt } from "./logic";
import { pendingExportPositions } from "./queries";

function refresh() {
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Export (Briefing 5.7)
// ---------------------------------------------------------------------------

/** Exportiert alle freigegebenen, noch nicht exportierten Positionen. Nie eine Position zweimal. */
export async function runExport(): Promise<FormState> {
  await requireSession();
  const erstelltAm = await appNow();
  const result = await db.transaction(async (tx) => {
    // Positionen sperren, damit ein zweiter, gleichzeitiger Export sie nicht auch erwischt.
    await tx.execute(sql`
      select fp.id from finding_positions fp
        join findings f on f.id = fp.finding_id
       where f.status = 'freigegeben' and fp.export_id is null
       for update of fp`);
    const positions = await pendingExportPositions(tx);
    const plan = planExport(positions);
    if (!plan.ok) return plan;
    const [exp] = await tx.insert(exports).values({ erstelltAm, dateiCsv: plan.csv }).returning({ id: exports.id });
    await tx
      .update(findingPositions)
      .set({ exportId: exp.id })
      .where(and(inArray(findingPositions.id, positions.map((p) => p.id)), isNull(findingPositions.exportId)));
    await tx
      .update(findings)
      .set({ status: "exportiert" })
      .where(inArray(findings.id, [...new Set(positions.map((p) => p.findingId))]));
    return { ok: true as const, id: exp.id, anzahl: positions.length };
  });
  refresh();
  if (!result.ok) return { error: result.error };
  return { ok: `Export #${result.id} mit ${result.anzahl} ${result.anzahl === 1 ? "Position" : "Positionen"} erstellt.` };
}

/** Versucht, die Positionen eines Exports erneut zu exportieren – wird immer blockiert. */
export async function reExport(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = Number(fd.get("exportId"));
  if (!Number.isInteger(id)) return { error: "Unbekannter Export." };
  const [exp] = await db.select().from(exports).where(eq(exports.id, id)).limit(1);
  if (!exp) return { error: "Diesen Export gibt es nicht." };
  const rows = await db
    .select({ p: findingPositions, c: cases, m: mandate })
    .from(findingPositions)
    .innerJoin(findings, eq(findings.id, findingPositions.findingId))
    .innerJoin(cases, eq(cases.id, findings.caseId))
    .innerJoin(mandate, eq(mandate.id, cases.mandateId))
    .where(eq(findingPositions.exportId, id))
    .orderBy(findingPositions.referenz);
  const plan = planExport(
    rows.map(({ p, c, m }) => ({
      referenz: p.referenz,
      mandat: `${m.objektId} ${m.wegName}`,
      vorgang: c.id,
      bezeichnung: p.bezeichnung,
      ruleKey: "",
      mengeMilli: p.mengeMilli,
      satzCent: p.satzCent,
      betragCent: p.betragCent,
      exportId: p.exportId,
      exportDatum: formatDate(exp.erstelltAm.toISOString()),
    })),
  );
  return plan.ok ? { error: "Unerwartet: Positionen ohne Export gefunden." } : { error: plan.error };
}

/** Rechnung gestellt / Bezahlt – im Prototyp von Hand gesetzt (Briefing 7.5). */
export async function advanceFinding(fd: FormData) {
  await requireSession();
  const id = String(fd.get("findingId") ?? "");
  const [f] = await db.select().from(findings).where(eq(findings.id, id)).limit(1);
  if (!f) return;
  const next = naechsterSchritt(f.status);
  if (!next) return;
  const now = await appNow();
  await db
    .update(findings)
    .set(next === "rechnung_gestellt" ? { status: next, rechnungGestelltAm: now } : { status: next, bezahltAm: now })
    .where(and(eq(findings.id, id), eq(findings.status, f.status)));
  refresh();
}

// ---------------------------------------------------------------------------
// ERP-Rechnungen (Briefing 8.5)
// ---------------------------------------------------------------------------

async function insertInvoices(lines: ReturnType<typeof parseErpCsv>["lines"], quelle: "csv" | "formular") {
  const ms = await db.select({ id: mandate.id, objektId: mandate.objektId }).from(mandate);
  const byObjekt = new Map(ms.map((m) => [m.objektId, m.id]));
  const existing = await db.select().from(invoiceLines);
  const key = (mandateId: string, l: { rechnungsnr: string; caseRef: string; ruleKey: string }) =>
    `${mandateId}|${l.rechnungsnr}|${l.caseRef}|${l.ruleKey}`;
  const seen = new Set(existing.map((e) => key(e.mandateId, e)));
  const fehler: string[] = [];
  let neu = 0;
  let doppelt = 0;
  const now = await appNow();
  for (const l of lines) {
    const mandateId = byObjekt.get(l.objektId);
    if (!mandateId) {
      fehler.push(`${l.rechnungsnr}: Objekt ${l.objektId} unbekannt`);
      continue;
    }
    const k = key(mandateId, l);
    if (seen.has(k)) {
      doppelt += 1;
      continue;
    }
    seen.add(k);
    await db.insert(invoiceLines).values({
      mandateId,
      rechnungsnr: l.rechnungsnr,
      datum: l.datum,
      caseRef: l.caseRef,
      ruleKey: l.ruleKey,
      betragCent: l.betragCent,
      status: l.status,
      quelle,
      createdAt: now,
    });
    neu += 1;
  }
  // Rechnungen können Vorgänge betreffen, die gerade als Chance offen sind.
  const refs = [...new Set(lines.map((l) => l.caseRef))];
  if (refs.length) {
    const betroffen = await db.select({ id: cases.id }).from(cases).where(inArray(cases.id, refs));
    await recomputeCases(betroffen.map((c) => c.id));
  }
  return { neu, doppelt, fehler };
}

export async function importErp(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const file = fd.get("datei");
  if (!(file instanceof File) || file.size === 0) return { error: "Bitte eine CSV-Datei wählen." };
  if (file.size > 2 * 1024 * 1024) return { error: "Die Datei ist größer als 2 MB." };
  const parsed = parseErpCsv(await file.text());
  if (parsed.lines.length === 0) {
    return { error: parsed.fehler.length ? `Nichts übernommen: ${parsed.fehler.slice(0, 5).join(" · ")}` : "Die Datei enthält keine Rechnungen." };
  }
  const r = await insertInvoices(parsed.lines, "csv");
  refresh();
  const fehler = [...parsed.fehler, ...r.fehler];
  const teile = [`${r.neu} ${r.neu === 1 ? "Rechnungsposition" : "Rechnungspositionen"} übernommen`];
  if (r.doppelt) teile.push(`${r.doppelt} schon vorhanden`);
  if (fehler.length) teile.push(`nicht übernommen: ${fehler.slice(0, 5).join(" · ")}${fehler.length > 5 ? " …" : ""}`);
  return r.neu > 0 ? { ok: `${teile.join(" · ")}.` } : { error: `${teile.join(" · ")}.` };
}

const invoiceSchema = z.object({
  objektId: z.string().trim().min(1, "Bitte eine WEG wählen."),
  rechnungsnr: z.string().trim().min(1, "Bitte die Rechnungsnummer angeben.").max(40),
  datum: z.string().transform((s, ctx) => parseGermanDate(s) ?? (ctx.addIssue({ code: "custom", message: "Bitte ein Datum wählen." }), z.NEVER)),
  caseRef: z.string().trim().min(1, "Bitte den Vorgang angeben (z. B. F-2610-031).").max(40),
  ruleKey: z.string().trim().min(1, "Bitte die Klausel angeben (z. B. 5.4).").max(20).transform((s) => s.replace(/^§\s*/, "")),
  betrag: z.string().transform((s, ctx) => parseEuroToCent(s) ?? (ctx.addIssue({ code: "custom", message: "Bitte einen Betrag wie „85,00“ eingeben." }), z.NEVER)),
  status: z.string().trim().max(30),
});

export async function addInvoice(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const get = (k: string) => String(fd.get(k) ?? "");
  const parsed = invoiceSchema.safeParse({
    objektId: get("objektId"),
    rechnungsnr: get("rechnungsnr"),
    datum: get("datum"),
    caseRef: get("caseRef"),
    ruleKey: get("ruleKey"),
    betrag: get("betrag"),
    status: get("status"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Eingabe ungültig." };
  const d = parsed.data;
  const r = await insertInvoices([{ ...d, betragCent: d.betrag, status: d.status || "gestellt" }], "formular");
  refresh();
  if (r.fehler.length) return { error: r.fehler[0] };
  if (r.doppelt) return { error: "Diese Rechnungsposition gibt es schon." };
  return { ok: `Rechnung ${d.rechnungsnr} übernommen.` };
}

export async function deleteInvoice(fd: FormData) {
  await requireSession();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const [i] = await db.delete(invoiceLines).where(eq(invoiceLines.id, id)).returning({ caseRef: invoiceLines.caseRef });
  if (i) {
    const betroffen = await db.select({ id: cases.id }).from(cases).where(eq(cases.id, i.caseRef));
    await recomputeCases(betroffen.map((c) => c.id));
  }
  refresh();
}
