/**
 * CSV-Export für die Buchhaltung mit Schutz vor Doppelversand (Briefing 5.7, PLAN F15).
 * Format: Mandat;Vorgang;Position;Menge;Satz;Betrag;Referenz – Semikolon, deutsches
 * Dezimalkomma, UTF-8 mit BOM (damit Excel Umlaute richtig anzeigt), Zeilenende CRLF.
 */
import { formatCentPlain, formatMenge } from "@/lib/format";

export type ExportPosition = {
  referenz: string;
  /** z. B. „1048 Sonnenhof 12“ */
  mandat: string;
  vorgang: string;
  bezeichnung: string;
  ruleKey: string;
  mengeMilli: number;
  satzCent: number;
  betragCent: number;
  /** Bereits exportiert? Dann Nummer und Datum des ersten Exports. */
  exportId: number | null;
  exportDatum?: string | null;
};

export const CSV_HEADER = ["Mandat", "Vorgang", "Position", "Menge", "Satz", "Betrag", "Referenz"];

function cell(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function csvLine(p: ExportPosition): string {
  return [
    p.mandat,
    p.vorgang,
    `${p.bezeichnung} §${p.ruleKey}`,
    formatMenge(p.mengeMilli),
    formatCentPlain(p.satzCent),
    formatCentPlain(p.betragCent),
    p.referenz,
  ]
    .map(cell)
    .join(";");
}

export function buildCsv(positions: ExportPosition[]): string {
  return `\uFEFF${[CSV_HEADER.join(";"), ...positions.map(csvLine)].join("\r\n")}\r\n`;
}

export type ExportPlan = { ok: true; csv: string; referenzen: string[] } | { ok: false; error: string };

/** Prüft, dass keine Position schon exportiert wurde, und baut die CSV. */
export function planExport(positions: ExportPosition[]): ExportPlan {
  if (positions.length === 0) return { ok: false, error: "Es gibt keine freigegebenen Positionen zum Exportieren." };
  const doppelt = positions.filter((p) => p.exportId !== null);
  if (doppelt.length > 0) {
    const first = doppelt[0];
    const wann = first.exportDatum ? ` am ${first.exportDatum}` : "";
    return {
      ok: false,
      error:
        `Doppelversand verhindert: ${doppelt.map((p) => p.referenz).join(", ")} ` +
        `wurde bereits mit Export #${first.exportId}${wann} exportiert.`,
    };
  }
  const referenzen = positions.map((p) => p.referenz);
  if (new Set(referenzen).size !== referenzen.length) {
    return { ok: false, error: "Eine Referenz kommt mehrfach vor – Export abgebrochen." };
  }
  return { ok: true, csv: buildCsv(positions), referenzen };
}
