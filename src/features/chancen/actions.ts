"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/ui/form-message";
import { requireSession } from "@/lib/auth/session";
import { appNow } from "@/lib/clock";
import { db } from "@/lib/db/client";
import { cases, contracts, findingPositions, findings, rules, staff } from "@/lib/db/schema";
import { recomputeCase } from "@/lib/findings/recompute";
import { freigabeMoeglich, OFFEN } from "./logic";

const isFindingId = (s: string) => /^CH-\d{1,9}$/.test(s);

async function knownPerson(name: string) {
  if (!name) return false;
  return (await db.select({ id: staff.id }).from(staff).where(eq(staff.name, name)).limit(1)).length > 0;
}

function refresh(findingId: string, caseId: string) {
  revalidatePath(`/chancen/${findingId}`);
  revalidatePath(`/faelle/${caseId}`);
  revalidatePath("/", "layout");
}

/**
 * Freigeben (Briefing 5.7): vorher frisch neu rechnen, dann nur mit allen bestandenen
 * Prüfschritten. Gespeichert werden Person, Zeitpunkt und ein Abbild der Regeln.
 */
export async function releaseFinding(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = String(fd.get("findingId") ?? "");
  const person = String(fd.get("person") ?? "").trim();
  if (!isFindingId(id)) return { error: "Unbekannte Chance." };
  if (!(await knownPerson(person))) return { error: "Bitte auswählen, wer freigibt." };

  const [vorher] = await db.select().from(findings).where(eq(findings.id, id)).limit(1);
  if (!vorher) return { error: "Diese Chance gibt es nicht mehr." };
  if (!OFFEN.includes(vorher.status)) return { error: "Diese Chance ist nicht mehr offen." };

  await recomputeCase(vorher.caseId);
  const [f] = await db.select().from(findings).where(eq(findings.id, id)).limit(1);
  if (!f) {
    refresh(id, vorher.caseId);
    return { error: "Nach der Neuberechnung gibt es hier nichts mehr abzurechnen." };
  }
  const positions = await db
    .select({ p: findingPositions, r: rules, version: contracts.version })
    .from(findingPositions)
    .leftJoin(rules, eq(rules.id, findingPositions.ruleId))
    .leftJoin(contracts, eq(contracts.id, rules.contractId))
    .where(eq(findingPositions.findingId, id));
  if (!freigabeMoeglich(f.status, f.pruefschritte, positions.length)) {
    refresh(id, f.caseId);
    const offen = f.pruefschritte.filter((s) => !s.ok).map((s) => s.titel);
    return {
      error: offen.length
        ? `Freigabe nicht möglich – offen: ${offen.join(", ")}.`
        : "Freigabe nicht möglich – der Betrag hat sich geändert, bitte erneut prüfen.",
    };
  }
  if (f.summeCent !== vorher.summeCent) {
    refresh(id, f.caseId);
    return { error: "Der Betrag hat sich gerade geändert. Bitte den neuen Vorschlag prüfen und erneut freigeben." };
  }

  const updated = await db
    .update(findings)
    .set({
      status: "freigegeben",
      freigegebenVon: person,
      freigegebenAm: await appNow(),
      regelVersionen: positions.map(({ p, r, version }) => ({
        referenz: p.referenz,
        ruleKey: r?.ruleKey ?? null,
        bezeichnung: r?.bezeichnung ?? p.bezeichnung,
        regelVersion: r?.version ?? null,
        vertragVersion: version ?? null,
        typ: r?.typ ?? null,
        satzCent: r?.satzCent ?? null,
        betragCent: r?.betragCent ?? null,
        triggerMin: r?.triggerMin ?? null,
        basis: r?.basis ?? null,
        bestaetigtVon: r?.bestaetigtVon ?? null,
      })),
    })
    .where(and(eq(findings.id, id), inArray(findings.status, ["neu", "in_pruefung"])))
    .returning({ id: findings.id });
  refresh(id, f.caseId);
  if (updated.length === 0) return { error: "Diese Chance wurde gerade geändert. Bitte neu laden." };
  return { ok: `Freigegeben von ${person}.` };
}

/** Verwerfen verlangt einen Grund. Die Positionen bleiben erhalten und werden nicht erneut vorgeschlagen. */
export async function rejectFinding(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireSession();
  const id = String(fd.get("findingId") ?? "");
  const person = String(fd.get("person") ?? "").trim();
  const grund = String(fd.get("grund") ?? "").trim().slice(0, 300);
  if (!isFindingId(id)) return { error: "Unbekannte Chance." };
  if (grund.length < 3) return { error: "Bitte einen Grund angeben." };
  if (!(await knownPerson(person))) return { error: "Bitte auswählen, wer verwirft." };
  // Auch eine noch wartende Zeitregel gilt als verworfen – sonst käme der Vorgang mit der
  // nächsten Neuberechnung als neue Chance zurück.
  const [f] = await db
    .select({ status: findings.status, caseId: findings.caseId, kategorie: cases.kategorie, mandateId: cases.mandateId })
    .from(findings)
    .innerJoin(cases, eq(cases.id, findings.caseId))
    .where(eq(findings.id, id))
    .limit(1);
  const verworfeneRegeln: Record<string, unknown>[] = [];
  if (f?.status === "wartet") {
    const zeit = await db
      .select({ ruleKey: rules.ruleKey })
      .from(rules)
      .innerJoin(contracts, eq(contracts.id, rules.contractId))
      .where(
        and(
          eq(contracts.mandateId, f.mandateId),
          eq(rules.typ, "zeit"),
          eq(rules.status, "bestaetigt"),
          eq(rules.kategorie, f.kategorie),
        ),
      );
    for (const z of zeit) verworfeneRegeln.push({ ruleKey: z.ruleKey, typ: "zeit", verworfen: true });
  }
  const updated = await db
    .update(findings)
    .set({ status: "verworfen", verwurfsgrund: grund, verworfenVon: person, regelVersionen: verworfeneRegeln })
    .where(and(eq(findings.id, id), inArray(findings.status, OFFEN)))
    .returning({ caseId: findings.caseId });
  if (updated.length === 0) return { error: "Diese Chance ist nicht mehr offen." };
  refresh(id, updated[0].caseId);
  return { ok: "Verworfen." };
}
