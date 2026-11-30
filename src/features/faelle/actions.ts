"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/features/ui/form-message";
import { assignActivities } from "@/lib/ai/assign";
import { summarizeCase } from "@/lib/ai/summary";
import { requireSession } from "@/lib/auth/session";
import { berlinDate } from "@/lib/date";
import { db } from "@/lib/db/client";
import { activities, cases, findingPositions, findings, mandate, staff, timeEntries } from "@/lib/db/schema";
import { recomputeCase, recomputeCases } from "@/lib/findings/recompute";
import { parseHoursToMinutes } from "@/lib/hours";
import { MAX_EML_BYTES, parseEml } from "@/lib/import/eml";
import { nextCaseId, parseActivityForm, parseCaseForm } from "./validation";

const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

function refresh(caseIds: (string | null | undefined)[] = []) {
  for (const id of caseIds) if (id) revalidatePath(`/faelle/${id}`);
  revalidatePath("/", "layout");
}

async function insertCase(values: Omit<typeof cases.$inferInsert, "id">): Promise<string> {
  // Nummer im Muster F-JJMM-NNN; bei gleichzeitigem Anlegen erneut versuchen.
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await db.select({ id: cases.id }).from(cases);
    const id = nextCaseId(values.eroeffnetAm, existing.map((c) => c.id));
    const inserted = await db.insert(cases).values({ ...values, id }).onConflictDoNothing().returning({ id: cases.id });
    if (inserted.length > 0) return id;
  }
  throw new Error("Vorgangsnummer konnte nicht vergeben werden.");
}

// ---------------------------------------------------------------------------
// Vorgänge
// ---------------------------------------------------------------------------

export async function createCase(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const parsed = parseCaseForm(fd);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Eingabe ungültig." };
  const [m] = await db.select({ id: mandate.id }).from(mandate).where(eq(mandate.id, parsed.data.mandateId)).limit(1);
  if (!m) return { error: "Diese WEG gibt es nicht mehr." };
  const id = await insertCase({ ...parsed.data, herkunft: "hand" });
  refresh();
  redirect(`/faelle/${id}`);
}

export async function deleteCase(fd: FormData) {
  await requireSession();
  const id = String(fd.get("caseId") ?? "");
  // Zugeordnete Aktivitäten wandern zurück in den Posteingang.
  await db.transaction(async (tx) => {
    await tx
      .update(activities)
      .set({ caseId: null, zuordnungSicherheit: "offen", zuordnungGrund: null, zuordnungVon: null })
      .where(eq(activities.caseId, id));
    await tx.delete(cases).where(eq(cases.id, id));
  });
  refresh();
  redirect("/faelle");
}

/** KI-Vorschlag „neuer Vorgang“ übernehmen: Vorgang anlegen und die Aktivität zuordnen. */
export async function createCaseFromSuggestion(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const activityId = String(fd.get("activityId") ?? "");
  if (!isUuid(activityId)) return { error: "Unbekannte Aktivität." };
  const [a] = await db.select().from(activities).where(eq(activities.id, activityId)).limit(1);
  if (!a?.mandateId || !a.vorschlagNeuerVorgang) return { error: "Für diese Aktivität gibt es keinen Vorschlag." };
  const v = a.vorschlagNeuerVorgang;
  const id = await insertCase({
    mandateId: a.mandateId,
    titel: v.titel,
    kategorie: v.kategorie,
    eroeffnetAm: berlinDate(a.zeitpunkt),
    verantwortlich: "",
    herkunft: "ki_vorschlag",
  });
  await db
    .update(activities)
    .set({
      caseId: id,
      zuordnungSicherheit: "sicher",
      zuordnungVon: "mensch",
      zuordnungGrund: "neuer Vorgang aus KI-Vorschlag angelegt",
      vorschlagNeuerVorgang: null,
    })
    .where(eq(activities.id, activityId));
  await recomputeCase(id);
  refresh([id]);
  redirect(`/faelle/${id}`);
}

// ---------------------------------------------------------------------------
// Posteingang
// ---------------------------------------------------------------------------

export async function addActivity(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const parsed = parseActivityForm(fd);
  if (!parsed.ok) return { error: parsed.error };
  await db.insert(activities).values({ ...parsed.activity, importArt: "formular" });
  refresh();
  return { ok: "Im Posteingang." };
}

export async function uploadEml(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const files = fd.getAll("dateien").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Bitte .eml-Dateien wählen." };
  if (files.length > 30) return { error: "Höchstens 30 Dateien auf einmal." };
  const fehler: string[] = [];
  let ok = 0;
  for (const file of files) {
    if (file.size > MAX_EML_BYTES) {
      fehler.push(`${file.name}: größer als 2 MB`);
      continue;
    }
    try {
      const mail = await parseEml(new Uint8Array(await file.arrayBuffer()));
      await db.insert(activities).values({ quelle: "email", ...mail, flags: {}, importArt: "eml" });
      ok += 1;
    } catch (error) {
      fehler.push(`${file.name}: ${error instanceof Error ? error.message : "nicht lesbar"}`);
    }
  }
  refresh();
  if (ok === 0) return { error: fehler.join(" · ") };
  const text = ok === 1 ? "1 E-Mail im Posteingang." : `${ok} E-Mails im Posteingang.`;
  return fehler.length ? { ok: `${text} Nicht übernommen: ${fehler.join(" · ")}` } : { ok: text };
}

/** KI-Aufgabe 6.2: alle offenen Aktivitäten zuordnen. */
export async function assignInbox(): Promise<FormState> {
  await requireSession();
  const offen = await db.select().from(activities).where(eq(activities.zuordnungSicherheit, "offen"));
  if (offen.length === 0) return { error: "Der Posteingang ist leer." };
  const [ms, cs] = await Promise.all([db.select().from(mandate), db.select().from(cases)]);
  if (ms.length === 0) return { error: "Lege zuerst eine WEG an." };

  const result = await assignActivities(
    offen.map((a) => ({
      id: a.id,
      quelle: a.quelle,
      zeitpunkt: a.zeitpunkt.toISOString(),
      absender: a.absender,
      empfaenger: a.empfaenger,
      betreff: a.betreff,
      text: a.text,
    })),
    ms.map((m) => ({ id: m.id, wegName: m.wegName, adresse: m.adresse, aliase: m.aliase })),
    cs.map((c) => ({
      id: c.id,
      mandateId: c.mandateId,
      titel: c.titel,
      kategorie: c.kategorie,
      schluesselwoerter: c.schluesselwoerter,
      schadennummern: c.schadennummern,
    })),
  );
  if (!result.ok) return { error: result.error };

  await db.transaction(async (tx) => {
    for (const z of result.assignments) {
      await tx
        .update(activities)
        .set({
          mandateId: z.mandateId,
          caseId: z.caseId,
          zuordnungSicherheit: z.sicherheit,
          zuordnungGrund: z.grund,
          zuordnungVon: z.sicherheit === "offen" ? null : "ki",
          vorschlagNeuerVorgang: z.neuerVorgang,
        })
        .where(and(eq(activities.id, z.activityId), eq(activities.zuordnungSicherheit, "offen")));
    }
  });
  const betroffen = result.assignments.map((z) => z.caseId).filter((x): x is string => Boolean(x));
  await recomputeCases(betroffen);
  refresh(betroffen);

  const zugeordnet = result.assignments.filter((z) => z.caseId).length;
  const anderer = result.assignments.filter((z) => z.sicherheit === "anderer_vorgang").length;
  const pruefen = result.assignments.filter((z) => z.sicherheit === "pruefen").length;
  const teile = [`${zugeordnet} von ${result.assignments.length} zugeordnet`];
  if (pruefen) teile.push(`${pruefen} bitte prüfen`);
  if (anderer) teile.push(`${anderer} anderer Vorgang`);
  const offenBleibt = result.assignments.length - zugeordnet - anderer;
  if (offenBleibt) teile.push(`${offenBleibt} offen`);
  return { ok: `${teile.join(" · ")}${result.modus === "mock" ? " (Mock-Modus)" : ""}.` };
}

/**
 * Zuordnung von Hand ändern. Ziel: eine Vorgangsnummer, „anderer“ (anderer Vorgang) oder
 * „offen“ (zurück in den Posteingang).
 */
export async function setAssignment(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const activityId = String(fd.get("activityId") ?? "");
  const ziel = String(fd.get("ziel") ?? "");
  if (!isUuid(activityId)) return { error: "Unbekannte Aktivität." };
  const [a] = await db.select().from(activities).where(eq(activities.id, activityId)).limit(1);
  if (!a) return { error: "Diese Aktivität gibt es nicht mehr." };

  let update: Partial<typeof activities.$inferInsert>;
  if (ziel === "offen") {
    update = { caseId: null, zuordnungSicherheit: "offen", zuordnungVon: null, zuordnungGrund: null };
  } else if (ziel === "anderer") {
    update = { caseId: null, zuordnungSicherheit: "anderer_vorgang", zuordnungVon: "mensch", zuordnungGrund: "von Hand: anderer Vorgang" };
  } else {
    const [c] = await db.select().from(cases).where(eq(cases.id, ziel)).limit(1);
    if (!c) return { error: "Diesen Vorgang gibt es nicht." };
    update = {
      caseId: c.id,
      mandateId: c.mandateId,
      zuordnungSicherheit: "sicher",
      zuordnungVon: "mensch",
      zuordnungGrund: "von Hand zugeordnet",
      vorschlagNeuerVorgang: null,
    };
  }
  await db.update(activities).set(update).where(eq(activities.id, activityId));
  const betroffen = [a.caseId, update.caseId ?? null].filter((x): x is string => Boolean(x));
  await recomputeCases(betroffen);
  refresh(betroffen);
  return { ok: "Zuordnung gespeichert." };
}

/** „bitte prüfen“ → sicher (PLAN F5). */
export async function confirmAssignment(fd: FormData) {
  await requireSession();
  const activityId = String(fd.get("activityId") ?? "");
  if (!isUuid(activityId)) return;
  const [a] = await db
    .update(activities)
    .set({
      zuordnungSicherheit: "sicher",
      zuordnungVon: "mensch",
      zuordnungGrund: sql`coalesce(${activities.zuordnungGrund} || ' – ', '') || 'von Hand bestätigt'`,
    })
    .where(and(eq(activities.id, activityId), eq(activities.zuordnungSicherheit, "pruefen")))
    .returning({ caseId: activities.caseId });
  if (a?.caseId) await recomputeCase(a.caseId);
  refresh([a?.caseId]);
}

export async function deleteActivity(fd: FormData) {
  await requireSession();
  const activityId = String(fd.get("activityId") ?? "");
  if (!isUuid(activityId)) return;
  const [a] = await db.delete(activities).where(eq(activities.id, activityId)).returning({ caseId: activities.caseId });
  if (a?.caseId) await recomputeCase(a.caseId);
  refresh([a?.caseId]);
}

// ---------------------------------------------------------------------------
// Zeit und Zusammenfassung
// ---------------------------------------------------------------------------

/** Ein Eintrag je Person und Vorgang; Speichern ersetzt ihn (PLAN F6). Nie geschätzt. */
export async function saveTime(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const caseId = String(fd.get("caseId") ?? "");
  const person = String(fd.get("person") ?? "").trim();
  const minuten = parseHoursToMinutes(String(fd.get("stunden") ?? ""));
  const erfasstAm = String(fd.get("erfasstAm") ?? "");
  const notiz = String(fd.get("notiz") ?? "").trim().slice(0, 300);

  const [c] = await db.select().from(cases).where(eq(cases.id, caseId)).limit(1);
  if (!c) return { error: "Diesen Vorgang gibt es nicht mehr." };
  if (minuten === null) return { error: "Bitte die Zeit in Stunden angeben, z. B. 3,8." };
  if (minuten > 200 * 60) return { error: "Mehr als 200 Stunden? Bitte prüfen." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(erfasstAm)) return { error: "Bitte ein Datum wählen." };
  const known = await db.select({ id: staff.id }).from(staff).where(eq(staff.name, person)).limit(1);
  if (known.length === 0) return { error: "Bitte auswählen, wer die Zeit erfasst." };

  // Zeit, die schon exportiert wurde, ist gesperrt (PLAN F11).
  const funde = await db.select({ id: findings.id }).from(findings).where(eq(findings.caseId, caseId));
  if (funde.length) {
    const exportiert = await db
      .select({ exportId: findingPositions.exportId })
      .from(findingPositions)
      .where(and(inArray(findingPositions.findingId, funde.map((f) => f.id)), eq(findingPositions.einheit, "h")));
    const ex = exportiert.find((e) => e.exportId !== null);
    if (ex) return { error: `Die Zeit wurde bereits mit Export #${ex.exportId} abgerechnet und ist gesperrt.` };
  }

  if (minuten === 0) {
    await db.delete(timeEntries).where(and(eq(timeEntries.caseId, caseId), eq(timeEntries.person, person)));
  } else {
    await db
      .insert(timeEntries)
      .values({ caseId, person, minuten, kategorie: c.kategorie, erfasstAm, notiz })
      .onConflictDoUpdate({
        target: [timeEntries.caseId, timeEntries.person],
        set: { minuten, erfasstAm, notiz, kategorie: c.kategorie },
      });
  }
  await recomputeCase(caseId);
  refresh([caseId]);
  return { ok: minuten === 0 ? "Zeiteintrag entfernt." : "Zeit gespeichert." };
}

export async function generateSummary(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const caseId = String(fd.get("caseId") ?? "");
  const [c] = await db.select().from(cases).where(eq(cases.id, caseId)).limit(1);
  if (!c) return { error: "Diesen Vorgang gibt es nicht mehr." };
  const acts = await db
    .select()
    .from(activities)
    .where(and(eq(activities.caseId, caseId), inArray(activities.zuordnungSicherheit, ["sicher", "pruefen"])));
  const result = await summarizeCase(
    c.id,
    c.titel,
    acts
      .sort((a, b) => a.zeitpunkt.getTime() - b.zeitpunkt.getTime())
      .map((a) => ({ quelle: a.quelle, datum: berlinDate(a.zeitpunkt), betreff: a.betreff, text: a.text })),
  );
  if (!result.ok) return { error: result.error };
  await db.update(cases).set({ zusammenfassung: result.text }).where(eq(cases.id, caseId));
  refresh([caseId]);
  return { ok: result.modus === "mock" ? "Erstellt (Mock-Modus)." : "Erstellt." };
}
