/**
 * ERP-Export bestehender Rechnungen (Briefing 8.5):
 *   mandat;rechnungsnr;datum;case_ref;rule_key;betrag;status
 *   1085;R-2026-0912;14.10.2026;F-2610-031;5.4;85,00;bezahlt
 * Semikolon, deutsches Datum und Dezimalkomma. Fehlerhafte Zeilen werden einzeln gemeldet.
 */
import { parseEuroToCent } from "@/lib/money-input";

export type ErpLine = {
  objektId: string;
  rechnungsnr: string;
  datum: string; // YYYY-MM-DD
  caseRef: string;
  ruleKey: string;
  betragCent: number;
  status: string;
};

export type ErpParseResult = { lines: ErpLine[]; fehler: string[] };

const HEADER = ["mandat", "rechnungsnr", "datum", "case_ref", "rule_key", "betrag", "status"];

function splitLine(line: string): string[] {
  // Einfaches CSV mit Semikolon; Felder in Anführungszeichen dürfen ein Semikolon enthalten.
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === ";" && !quoted) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseGermanDate(s: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s.trim());
  if (!m) return /^\d{4}-\d{2}-\d{2}$/.test(s.trim()) ? s.trim() : null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseErpCsv(text: string): ErpParseResult {
  const rows = text.replace(/^﻿/, "").split(/\r?\n/);
  const lines: ErpLine[] = [];
  const fehler: string[] = [];
  let headerSeen = false;

  rows.forEach((raw, i) => {
    const nr = i + 1;
    if (!raw.trim()) return;
    const cells = splitLine(raw);
    if (!headerSeen && cells.map((c) => c.toLowerCase()).join(";") === HEADER.join(";")) {
      headerSeen = true;
      return;
    }
    if (cells.length !== HEADER.length) {
      fehler.push(`Zeile ${nr}: ${cells.length} statt ${HEADER.length} Spalten`);
      return;
    }
    const [objektId, rechnungsnr, datumRaw, caseRef, ruleKey, betragRaw, status] = cells;
    const datum = parseGermanDate(datumRaw);
    const betragCent = parseEuroToCent(betragRaw);
    if (!objektId || !rechnungsnr || !caseRef || !ruleKey) fehler.push(`Zeile ${nr}: Pflichtfeld leer`);
    else if (!datum) fehler.push(`Zeile ${nr}: Datum „${datumRaw}“ ungültig`);
    else if (betragCent === null) fehler.push(`Zeile ${nr}: Betrag „${betragRaw}“ ungültig`);
    else lines.push({ objektId, rechnungsnr, datum, caseRef, ruleKey: ruleKey.replace(/^§\s*/, ""), betragCent, status: status.toLowerCase() });
  });
  return { lines, fehler };
}
