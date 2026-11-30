import "server-only";
import { z } from "zod";
import fixture from "../../../fixtures/activities/sonnenhof12.json";
import { structuredCall } from "./call";
import { aiMode } from "./config";

const SummarySchema = z.object({ zusammenfassung: z.string().describe("2–3 sachliche Sätze auf Deutsch") });

const SUMMARY_SYSTEM = `Du fasst einen Vorgang einer WEG-Hausverwaltung für die Verwalterin zusammen: 2–3 sachliche Sätze auf Deutsch. Was ist passiert, was wurde veranlasst, welche Termine und Abstimmungen gab es. Keine Bewertung, keine Beträge der Verwaltung, keine Zeitschätzung, nichts erfinden.`;

type Act = { quelle: string; datum: string; betreff: string; text: string };

const QUELLE: Record<string, [string, string]> = {
  email: ["E-Mail", "E-Mails"],
  telefon: ["Telefonnotiz", "Telefonnotizen"],
  kalender: ["Termin", "Termine"],
  protokoll: ["Protokoll", "Protokolle"],
};

/** Mock: fester Text für den Leitfall, sonst eine einfache Aufzählung. */
export function mockSummary(caseId: string, titel: string, acts: Act[]): string {
  if (caseId === fixture.vorgang.id) return fixture.zusammenfassung;
  if (acts.length === 0) return `${titel}: noch keine zugeordneten Aktivitäten.`;
  const counts = Object.entries(QUELLE)
    .map(([k, [eins, mehr]]) => {
      const n = acts.filter((a) => a.quelle === k).length;
      return n === 0 ? null : `${n} ${n === 1 ? eins : mehr}`;
    })
    .filter(Boolean)
    .join(", ");
  const dates = acts.map((a) => a.datum).sort();
  const [y1, m1, d1] = dates[0].split("-");
  const [y2, m2, d2] = dates[dates.length - 1].split("-");
  return `${titel}: ${counts} vom ${d1}.${m1}.${y1 === y2 ? "" : y1} bis ${d2}.${m2}.${y2}. Zuletzt: „${acts[acts.length - 1].betreff}“.`;
}

export async function summarizeCase(
  caseId: string,
  titel: string,
  acts: Act[],
): Promise<{ ok: true; text: string; modus: "live" | "mock" } | { ok: false; error: string }> {
  if (aiMode() === "mock") return { ok: true, text: mockSummary(caseId, titel, acts), modus: "mock" };
  if (acts.length === 0) return { ok: false, error: "Noch keine Aktivitäten zum Zusammenfassen." };
  const result = await structuredCall({
    label: "Zusammenfassung",
    system: SUMMARY_SYSTEM,
    schema: SummarySchema,
    effort: "low",
    maxTokens: 4000,
    user: JSON.stringify({ vorgang: titel, aktivitaeten: acts.map((a) => ({ ...a, text: a.text.slice(0, 1500) })) }),
  });
  return result.ok ? { ok: true, text: result.data.zusammenfassung.trim(), modus: "live" } : result;
}
