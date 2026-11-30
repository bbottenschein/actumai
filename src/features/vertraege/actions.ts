"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/features/ui/form-message";
import { suggestRules } from "@/lib/ai/rules";
import { requireSession } from "@/lib/auth/session";
import { recomputeMandate } from "@/lib/findings/recompute";
import { db } from "@/lib/db/client";
import { contracts, mandate, rules, staff } from "@/lib/db/schema";
import { normalizePage, pdfToPages } from "@/lib/import/pdf";
import { confirmBlocker, parseRuleForm, type RuleFields } from "./rule-validation";
import { contractStatusFor, type MandateInput, overlaps, parseContractMeta, parseMandateForm } from "./validation";

const firstIssue = (e: { issues: { message: string }[] }) => e.issues[0]?.message ?? "Eingabe ungültig.";

function mandateValues(d: MandateInput) {
  return {
    wegName: d.wegName,
    objektId: d.objektId,
    adresse: d.adresse,
    aliase: d.aliase,
    einheiten: d.einheiten,
    grundhonorarCent: d.grundhonorar,
    verantwortlich: d.verantwortlich,
  };
}

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

async function staffExists(id: string | null) {
  if (!id) return true;
  return (await db.select({ id: staff.id }).from(staff).where(eq(staff.id, id)).limit(1)).length > 0;
}

// ---------------------------------------------------------------------------
// Mandate
// ---------------------------------------------------------------------------

export async function createMandate(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const parsed = parseMandateForm(fd);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  if (!(await staffExists(d.verantwortlich))) return { error: "Unbekannte Person." };
  let id: string;
  try {
    [{ id }] = await db
      .insert(mandate)
      .values(mandateValues(d))
      .returning({ id: mandate.id });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: `Die Objekt-Nummer ${d.objektId} gibt es schon.` };
    throw error;
  }
  revalidatePath("/", "layout");
  redirect(`/vertraege/${id}`);
}

export async function updateMandate(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = String(fd.get("id") ?? "");
  const parsed = parseMandateForm(fd);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const d = parsed.data;
  if (!(await staffExists(d.verantwortlich))) return { error: "Unbekannte Person." };
  try {
    const updated = await db
      .update(mandate)
      .set(mandateValues(d))
      .where(eq(mandate.id, id))
      .returning({ id: mandate.id });
    if (updated.length === 0) return { error: "Dieses Mandat gibt es nicht mehr." };
  } catch (error) {
    if (isUniqueViolation(error)) return { error: `Die Objekt-Nummer ${d.objektId} gibt es schon.` };
    throw error;
  }
  revalidatePath("/", "layout");
  return { ok: "Gespeichert." };
}

export async function deleteMandate(fd: FormData) {
  await requireSession();
  await db.delete(mandate).where(eq(mandate.id, String(fd.get("id") ?? "")));
  revalidatePath("/", "layout");
  redirect("/vertraege");
}

// ---------------------------------------------------------------------------
// Verträge
// ---------------------------------------------------------------------------

export async function addContract(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const mandateId = String(fd.get("mandateId") ?? "");
  const parsed = parseContractMeta(fd);
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const meta = parsed.data;

  const [m] = await db.select({ id: mandate.id }).from(mandate).where(eq(mandate.id, mandateId)).limit(1);
  if (!m) return { error: "Dieses Mandat gibt es nicht mehr." };

  const others = await db.select().from(contracts).where(eq(contracts.mandateId, mandateId));
  const clash = others.find((c) => overlaps(c, meta));
  if (clash) return { error: `Die Laufzeit überschneidet sich mit Version ${clash.version}.` };
  if (others.some((c) => c.version === meta.version)) {
    return { error: `Version ${meta.version} gibt es für dieses Mandat schon.` };
  }

  const file = fd.get("datei");
  let seiten: string[];
  let dateiname: string;
  if (file instanceof File && file.size > 0) {
    if (file.type && file.type !== "application/pdf") return { error: "Bitte eine PDF-Datei wählen." };
    try {
      ({ seiten } = await pdfToPages(new Uint8Array(await file.arrayBuffer())));
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Die PDF ließ sich nicht lesen." };
    }
    dateiname = file.name.slice(0, 160);
  } else {
    const text = normalizePage(meta.text);
    if (text.length < 20) return { error: "Bitte eine PDF wählen oder den Vertragstext einfügen." };
    seiten = [text];
    dateiname = "Eingefügter Text";
  }

  await db.insert(contracts).values({
    mandateId,
    version: meta.version,
    gueltigVon: meta.gueltigVon,
    gueltigBis: meta.gueltigBis,
    dateiname,
    seiten,
    volltext: seiten.join("\n\n"),
  });
  // Laufzeiten wirken auf Prüfschritt 2 aller Vorgänge der WEG.
  await recomputeMandate(mandateId);
  revalidatePath(`/vertraege/${mandateId}`);
  revalidatePath("/", "layout");
  return { ok: `Version ${meta.version} hinzugefügt.` };
}

export async function deleteContract(fd: FormData) {
  await requireSession();
  const id = String(fd.get("id") ?? "");
  const [c] = await db.delete(contracts).where(eq(contracts.id, id)).returning({ mandateId: contracts.mandateId });
  if (c) {
    await recomputeMandate(c.mandateId);
    revalidatePath(`/vertraege/${c.mandateId}`);
  }
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Regeln
// ---------------------------------------------------------------------------

async function afterRulesChanged(contractId: string) {
  const [c] = await db.select({ mandateId: contracts.mandateId }).from(contracts).where(eq(contracts.id, contractId));
  if (!c) return;
  const statuses = await db.select({ status: rules.status }).from(rules).where(eq(rules.contractId, contractId));
  await db
    .update(contracts)
    .set({ status: contractStatusFor(statuses.map((s) => s.status)) })
    .where(eq(contracts.id, contractId));
  // Regeln wirken auf alle Vorgänge der WEG (PLAN F10).
  await recomputeMandate(c.mandateId);
  revalidatePath(`/vertraege/${c.mandateId}`);
  revalidatePath("/", "layout");
}

/** KI-Aufgabe 6.1. Ersetzt nur KI-Vorschläge, die noch nicht bestätigt sind. */
export async function suggestRulesAction(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const contractId = String(fd.get("contractId") ?? "");
  const [c] = await db.select().from(contracts).where(eq(contracts.id, contractId)).limit(1);
  if (!c) return { error: "Diesen Vertrag gibt es nicht mehr." };

  const result = await suggestRules(c.seiten.length ? c.seiten : [c.volltext]);
  if (!result.ok) return { error: result.error };

  const bleiben = await db
    .select({ ruleKey: rules.ruleKey })
    .from(rules)
    .where(and(eq(rules.contractId, contractId), ne(rules.herkunft, "ki")));
  const bestaetigt = await db
    .select({ ruleKey: rules.ruleKey })
    .from(rules)
    .where(and(eq(rules.contractId, contractId), eq(rules.herkunft, "ki"), eq(rules.status, "bestaetigt")));
  const vorhanden = new Set([...bleiben, ...bestaetigt].map((r) => r.ruleKey));
  const neu = result.rules.filter((r) => !vorhanden.has(r.ruleKey));

  await db.transaction(async (tx) => {
    await tx
      .delete(rules)
      .where(and(eq(rules.contractId, contractId), eq(rules.herkunft, "ki"), ne(rules.status, "bestaetigt")));
    if (neu.length > 0) {
      await tx.insert(rules).values(neu.map((r) => ({ ...r, contractId, herkunft: "ki" as const })));
    }
  });
  await afterRulesChanged(contractId);

  const teile = [
    neu.length === 1 ? "1 Regel vorgeschlagen" : `${neu.length} Regeln vorgeschlagen`,
    result.modus === "mock" ? "(Mock-Modus)" : "",
  ].filter(Boolean);
  if (vorhanden.size > 0) teile.push(`– ${vorhanden.size} bestehende bleiben unverändert`);
  if (result.verworfen.length > 0) teile.push(`– verworfen: ${result.verworfen.join("; ")}`);
  return { ok: `${teile.join(" ")}.` };
}

function toFields(r: typeof rules.$inferSelect): RuleFields {
  return {
    ruleKey: r.ruleKey,
    bezeichnung: r.bezeichnung,
    typ: r.typ,
    kategorie: r.kategorie,
    triggerMin: r.triggerMin,
    basis: r.basis,
    satzCent: r.satzCent,
    betragCent: r.betragCent,
    bedingungText: r.bedingungText,
    quelleKlauselText: r.quelleKlauselText,
    quelleSeite: r.quelleSeite,
  };
}

export async function confirmRule(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = String(fd.get("ruleId") ?? "");
  const person = String(fd.get("person") ?? "").trim();
  const [r] = await db.select().from(rules).where(eq(rules.id, id)).limit(1);
  if (!r) return { error: "Diese Regel gibt es nicht mehr." };
  if (r.status === "gesperrt") return { error: "Gesperrte Regeln können nicht bestätigt werden – erst bearbeiten." };
  const known = await db.select({ name: staff.name }).from(staff).where(eq(staff.name, person)).limit(1);
  if (!person || known.length === 0) return { error: "Bitte auswählen, wer bestätigt." };
  const blocker = confirmBlocker(toFields(r));
  if (blocker) return { error: `Noch nicht vollständig: ${blocker}` };
  await db
    .update(rules)
    .set({ status: "bestaetigt", bestaetigtVon: person, bestaetigtAm: new Date() })
    .where(eq(rules.id, id));
  await afterRulesChanged(r.contractId);
  return { ok: "Bestätigt." };
}

/** Neue Regel von Hand oder Änderung einer bestehenden (danach wieder „zu prüfen“, PLAN F8). */
export async function saveRule(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = String(fd.get("ruleId") ?? "");
  const parsed = parseRuleForm(fd);
  if (!parsed.ok) return { error: parsed.error };
  const fields = parsed.rule;

  if (!id) {
    const contractId = String(fd.get("contractId") ?? "");
    const [c] = await db.select({ id: contracts.id }).from(contracts).where(eq(contracts.id, contractId)).limit(1);
    if (!c) return { error: "Diesen Vertrag gibt es nicht mehr." };
    const dup = await db
      .select({ id: rules.id })
      .from(rules)
      .where(and(eq(rules.contractId, contractId), eq(rules.ruleKey, fields.ruleKey)));
    if (dup.length > 0) return { error: `Zu § ${fields.ruleKey} gibt es schon eine Regel.` };
    await db.insert(rules).values({ ...fields, contractId, herkunft: "hand", status: "vorgeschlagen" });
    await afterRulesChanged(contractId);
    return { ok: `Regel § ${fields.ruleKey} angelegt – bitte bestätigen.` };
  }

  const [r] = await db.select().from(rules).where(eq(rules.id, id)).limit(1);
  if (!r) return { error: "Diese Regel gibt es nicht mehr." };
  const dup = await db
    .select({ id: rules.id })
    .from(rules)
    .where(and(eq(rules.contractId, r.contractId), eq(rules.ruleKey, fields.ruleKey), ne(rules.id, id)));
  if (dup.length > 0) return { error: `Zu § ${fields.ruleKey} gibt es schon eine Regel.` };

  const changed = JSON.stringify(toFields(r)) !== JSON.stringify(fields);
  if (!changed) return { ok: "Keine Änderung." };
  await db
    .update(rules)
    .set({
      ...fields,
      // Von Hand bearbeitet: ein erneuter KI-Vorschlag überschreibt die Regel nicht mehr.
      herkunft: "hand",
      status: "vorgeschlagen",
      sperrgrund: null,
      version: r.version + 1,
      bestaetigtVon: null,
      bestaetigtAm: null,
    })
    .where(eq(rules.id, id));
  await afterRulesChanged(r.contractId);
  return { ok: "Gespeichert – bitte erneut bestätigen." };
}

export async function deleteRule(fd: FormData) {
  await requireSession();
  const id = String(fd.get("ruleId") ?? "");
  const [r] = await db.delete(rules).where(eq(rules.id, id)).returning({ contractId: rules.contractId });
  if (r) await afterRulesChanged(r.contractId);
}

