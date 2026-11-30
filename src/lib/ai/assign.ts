import "server-only";
import {
  ASSIGN_SYSTEM,
  type AssignActivity,
  type AssignCase,
  type Assignment,
  type AssignMandate,
  AssignOutputSchema,
  assignHeuristic,
  validateAssignments,
} from "./assign-core";
import { structuredCall } from "./call";
import { aiMode } from "./config";

const CHUNK = 25;

export type AssignResult = { ok: true; assignments: Assignment[]; modus: "live" | "mock" } | { ok: false; error: string };

/** KI-Aufgabe 6.2 für den ganzen Posteingang. Im Mock-Modus: feste Heuristik. */
export async function assignActivities(
  activities: AssignActivity[],
  mandates: AssignMandate[],
  cases: AssignCase[],
): Promise<AssignResult> {
  if (aiMode() === "mock") return { ok: true, assignments: assignHeuristic(activities, mandates, cases), modus: "mock" };

  const kontext = {
    mandate: mandates.map((m) => ({ id: m.id, weg: m.wegName, adresse: m.adresse, aliase: m.aliase })),
    vorgaenge: cases.map((c) => ({
      id: c.id,
      mandate_id: c.mandateId,
      titel: c.titel,
      kategorie: c.kategorie,
      stichwoerter: c.schluesselwoerter,
      schadennummern: c.schadennummern,
    })),
  };
  const assignments: Assignment[] = [];
  for (let i = 0; i < activities.length; i += CHUNK) {
    const chunk = activities.slice(i, i + CHUNK);
    const result = await structuredCall({
      label: "Zuordnung",
      system: ASSIGN_SYSTEM,
      schema: AssignOutputSchema,
      effort: "low",
      user: JSON.stringify({
        ...kontext,
        aktivitaeten: chunk.map((a) => ({ ...a, text: a.text.slice(0, 3000) })),
      }),
    });
    if (!result.ok) return result;
    assignments.push(...validateAssignments(result.data, chunk, mandates, cases));
  }
  return { ok: true, assignments, modus: "live" };
}
