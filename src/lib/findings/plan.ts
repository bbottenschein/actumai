/**
 * Was passiert mit den Funden eines Vorgangs nach einer Neuberechnung? (PLAN F3, F10)
 * Rein und getestet; recompute.ts führt den Plan in der Datenbank aus.
 *
 * - „Offene“ Funde (neu, in Prüfung, wartet) werden aktualisiert oder entfernt.
 * - Freigegebene, exportierte, abgerechnete und von Hand verworfene Funde sind eingefroren.
 * - Automatisch verworfene Funde (ohne Positionen) entstehen nur, wenn der Vorgang sonst
 *   keinen Fund hat – etwa Lindenhof 5: „bereits berechnet (Rechnung R-…)“.
 */
import type { EngineResult, ProposedPosition, Pruefschritt } from "@/lib/engine/types";
import type { FindingStatus } from "@/lib/db/schema";

export const OPEN_STATUSES: FindingStatus[] = ["neu", "in_pruefung", "wartet"];

export type ExistingFinding = { id: string; status: FindingStatus; positionen: number };

export type FindingPlan =
  | { type: "nichts" }
  | {
      type: "speichern";
      /** null = neuer Fund */
      findingId: string | null;
      status: FindingStatus;
      wartegrund: string | null;
      verwurfsgrund: string | null;
      positions: ProposedPosition[];
      summeCent: number;
      pruefschritte: Pruefschritt[];
      /** Weitere offene oder automatisch verworfene Funde, die wegfallen. */
      loeschen: string[];
    }
  | { type: "loeschen"; loeschen: string[] };

export function planFinding(existing: ExistingFinding[], result: EngineResult): FindingPlan {
  const open = existing.filter((f) => OPEN_STATUSES.includes(f.status));
  const autoVerworfen = existing.filter((f) => f.status === "verworfen" && f.positionen === 0);
  const [main, ...weitereOffene] = open;

  if (result.kind === "nichts") {
    const weg = [...open, ...autoVerworfen].map((f) => f.id);
    return weg.length > 0 ? { type: "loeschen", loeschen: weg } : { type: "nichts" };
  }

  if (result.status === "verworfen") {
    // Ein offener Fund wird verworfen; sonst nur, wenn der Vorgang noch gar keinen Fund hat.
    const ziel = main ?? autoVerworfen[0] ?? null;
    if (!ziel && existing.length > 0) return { type: "nichts" };
    return {
      type: "speichern",
      findingId: ziel?.id ?? null,
      status: "verworfen",
      wartegrund: null,
      verwurfsgrund: result.verwurfsgrund,
      positions: [],
      summeCent: 0,
      pruefschritte: result.pruefschritte,
      loeschen: [...weitereOffene, ...autoVerworfen.filter((f) => f.id !== ziel?.id)].map((f) => f.id),
    };
  }

  // Neu oder wartet: „in Prüfung“ bleibt erhalten, solange nichts fehlt.
  const status: FindingStatus =
    result.status === "neu" && main?.status === "in_pruefung" ? "in_pruefung" : result.status;
  return {
    type: "speichern",
    findingId: main?.id ?? null,
    status,
    wartegrund: result.wartegrund,
    verwurfsgrund: null,
    positions: result.positions,
    summeCent: result.summeCent,
    pruefschritte: result.pruefschritte,
    loeschen: [...weitereOffene, ...autoVerworfen].map((f) => f.id),
  };
}
