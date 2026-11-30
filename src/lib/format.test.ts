import { describe, expect, it } from "vitest";
import { buildCsv, csvLine, planExport } from "./engine/export";
import { divRoundHalfUp, minutenZuMilliStunden } from "./engine/money";
import { formatCent, formatCentPlain, formatMenge, formatStunden, formatTagMonat } from "./format";

describe("Geld", () => {
  it("de-DE mit Tausenderpunkt", () => {
    expect(formatCent(43040)).toBe("430,40 €");
    expect(formatCent(5)).toBe("0,05 €");
    expect(formatCent(218490)).toBe("2.184,90 €");
    expect(formatCentPlain(16250)).toBe("162,50");
    expect(formatCentPlain(-910)).toBe("-9,10");
  });
});

describe("Mengen und Stunden (PLAN F14)", () => {
  it("höchstens 2 Nachkommastellen, ohne überflüssige Nullen", () => {
    expect(formatMenge(3800)).toBe("3,8");
    expect(formatMenge(minutenZuMilliStunden(229))).toBe("3,82");
    expect(formatMenge(1000)).toBe("1");
    expect(formatMenge(2800)).toBe("2,8");
    expect(formatStunden(228)).toBe("3,8 h");
    expect(formatStunden(30)).toBe("0,5 h");
  });
  it("Datum kurz", () => {
    expect(formatTagMonat("2026-11-04")).toBe("04.11.");
  });
});

describe("divRoundHalfUp", () => {
  it("rundet kaufmännisch und lehnt Kommazahlen ab", () => {
    expect(divRoundHalfUp(5, 2)).toBe(3);
    expect(divRoundHalfUp(4, 2)).toBe(2);
    expect(() => divRoundHalfUp(1.5, 2)).toThrow();
    expect(() => divRoundHalfUp(-1, 2)).toThrow();
  });
});

describe("CSV (PLAN F15, Entwurf 05)", () => {
  const pos = {
    referenz: "CH-4187-1",
    mandat: "1048 Sonnenhof 12",
    vorgang: "F-2611-048",
    bezeichnung: "Schadenskoordination",
    ruleKey: "5.3",
    mengeMilli: 3800,
    satzCent: 7800,
    betragCent: 29640,
    exportId: null,
  };

  it("Zeile wie im Entwurf", () => {
    expect(csvLine(pos)).toBe("1048 Sonnenhof 12;F-2611-048;Schadenskoordination §5.3;3,8;78,00;296,40;CH-4187-1");
  });

  it("BOM, Kopfzeile, CRLF", () => {
    const csv = buildCsv([pos]);
    expect(csv.startsWith("\uFEFFMandat;Vorgang;Position;Menge;Satz;Betrag;Referenz\r\n")).toBe(true);
    expect(csv.endsWith("CH-4187-1\r\n")).toBe(true);
  });

  it("Semikolon und Anführungszeichen im Text werden maskiert", () => {
    expect(csvLine({ ...pos, mandat: 'WEG "Am See"; Haus 2' })).toContain('"WEG ""Am See""; Haus 2"');
  });

  it("Doppelversand ohne bekanntes Datum", () => {
    expect(planExport([{ ...pos, exportId: 3 }])).toEqual({
      ok: false,
      error: "Doppelversand verhindert: CH-4187-1 wurde bereits mit Export #3 exportiert.",
    });
  });

  it("leerer Export und doppelte Referenzen werden abgelehnt", () => {
    expect(planExport([]).ok).toBe(false);
    expect(planExport([pos, pos]).ok).toBe(false);
  });
});
