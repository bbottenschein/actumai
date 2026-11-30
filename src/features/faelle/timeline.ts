/**
 * Zeitleiste der Fallakte (PLAN F9): alle Aktivitäten der WEG von Fallbeginn bis 14 Tage
 * danach (fremde ausgegraut); aufeinanderfolgende E-Mails mit gleicher Zuordnung gebündelt.
 */
import { addDays } from "@/lib/date";

export const WINDOW_DAYS = 14;

export type TimelineActivity = {
  id: string;
  quelle: string;
  datum: string;
  zeitpunktIso: string;
  caseId: string | null;
  sicherheit: string;
};

export type TimelineEntry<A extends TimelineActivity> = { erste: A; weitere: A[]; eigen: boolean };

export function timelineFor<A extends TimelineActivity>(caseId: string, eroeffnetAm: string, acts: A[]): TimelineEntry<A>[] {
  const ende = addDays(eroeffnetAm, WINDOW_DAYS);
  const sichtbar = acts
    .filter((a) => a.caseId === caseId || (a.datum >= eroeffnetAm && a.datum <= ende))
    .sort((a, b) => a.zeitpunktIso.localeCompare(b.zeitpunktIso));

  const entries: TimelineEntry<A>[] = [];
  for (const a of sichtbar) {
    const eigen = a.caseId === caseId;
    const last = entries[entries.length - 1];
    const buendeln =
      last &&
      a.quelle === "email" &&
      last.erste.quelle === "email" &&
      last.eigen === eigen &&
      last.erste.caseId === a.caseId &&
      last.erste.sicherheit === "sicher" &&
      a.sicherheit === "sicher";
    if (buendeln) last.weitere.push(a);
    else entries.push({ erste: a, weitere: [], eigen });
  }
  return entries;
}
