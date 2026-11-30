/** Reine Logik der Chancen-Seiten (PLAN F12, Entwürfe 03/04). */
import type { ChipTone } from "@/features/ui/chip";
import type { FindingStatus } from "@/lib/db/schema";
import type { Pruefschritt } from "@/lib/engine/types";
import { formatCent, formatMenge } from "@/lib/format";

export const OFFEN: FindingStatus[] = ["neu", "in_pruefung", "wartet"];
export const FREIGEGEBEN: FindingStatus[] = ["freigegeben", "exportiert", "rechnung_gestellt", "bezahlt"];

export type KpiFinding = { status: FindingStatus; summeCent: number; freigegebenAm: string | null };

/** Kennzahlen oben in der Chancen-Übersicht. `monat` = „2026-11“. */
export function computeKpis(funde: KpiFinding[], monat: string) {
  const offen = funde.filter((f) => OFFEN.includes(f.status));
  return {
    offen: offen.length,
    vorgeschlagenCent: offen.reduce((s, f) => s + f.summeCent, 0),
    fehlenderNachweis: funde.filter((f) => f.status === "wartet").length,
    freigegebenMonatCent: funde
      .filter((f) => FREIGEGEBEN.includes(f.status) && f.freigegebenAm?.slice(0, 7) === monat)
      .reduce((s, f) => s + f.summeCent, 0),
  };
}

/** Nachweis-Chip der Tabelle: was fehlt noch für die Freigabe? */
export function nachweis(
  status: FindingStatus,
  schritte: Pruefschritt[],
  vonHandVerworfen = false,
): { label: string; tone: ChipTone } {
  const failed = (key: string) => schritte.some((s) => s.key === key && !s.ok);
  if (status === "verworfen") return { label: vonHandVerworfen ? "von Hand verworfen" : "bereits berechnet", tone: "neutral" };
  if (status === "wartet" || failed("zeit")) return { label: "Zeit fehlt", tone: "warn" };
  if (failed("beleg")) return { label: "bitte prüfen", tone: "warn" };
  if (failed("vertrag")) return { label: "Vertrag ungültig", tone: "danger" };
  if (failed("weg")) return { label: "WEG unklar", tone: "danger" };
  return { label: "vollständig", tone: "ok" };
}

/** Betrag in der Tabelle: Summe, „offen“ oder „134,00 € + Zeit offen“ (PLAN F4). */
export function betragText(status: FindingStatus, summeCent: number): string {
  if (status === "verworfen") return "–";
  if (status === "wartet") return summeCent > 0 ? `${formatCent(summeCent)} + Zeit offen` : "offen";
  return formatCent(summeCent);
}

export type RechenwegPosition = {
  einheit: string;
  minuten: number | null;
  mengeMilli: number;
  satzCent: number;
  betragCent: number;
};

/** Rechenweg für das Nachweis-Paket. */
export function rechenweg(p: RechenwegPosition): string {
  if (p.einheit === "h" && p.minuten !== null) {
    return `${p.minuten} Min. = ${formatMenge(p.mengeMilli)} h × ${formatCent(p.satzCent)} = ${formatCent(p.betragCent)}`;
  }
  return `${formatMenge(p.mengeMilli)} × ${formatCent(p.satzCent)} = ${formatCent(p.betragCent)}`;
}

/** Freigabe nur, wenn alle Prüfschritte bestanden sind und etwas abzurechnen ist (Briefing 5.6). */
export function freigabeMoeglich(status: FindingStatus, schritte: Pruefschritt[], positionen: number): boolean {
  return (status === "neu" || status === "in_pruefung") && positionen > 0 && schritte.length > 0 && schritte.every((s) => s.ok);
}
