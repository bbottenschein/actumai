import { describe, expect, it } from "vitest";
import { parseErpCsv, parseGermanDate } from "./erp-csv";

const briefing = `mandat;rechnungsnr;datum;case_ref;rule_key;betrag;status
1085;R-2026-0912;14.10.2026;F-2610-031;5.4;85,00;bezahlt
1052;R-2026-0874;30.09.2026;F-2609-017;4.2;285,00;bezahlt
1063;R-2026-0951;02.11.2026;F-2610-044;6.1;162,50;gestellt
`;

describe("parseErpCsv", () => {
  it("liest den ERP-Export aus dem Briefing", () => {
    const r = parseErpCsv(briefing);
    expect(r.fehler).toEqual([]);
    expect(r.lines).toEqual([
      { objektId: "1085", rechnungsnr: "R-2026-0912", datum: "2026-10-14", caseRef: "F-2610-031", ruleKey: "5.4", betragCent: 8500, status: "bezahlt" },
      { objektId: "1052", rechnungsnr: "R-2026-0874", datum: "2026-09-30", caseRef: "F-2609-017", ruleKey: "4.2", betragCent: 28500, status: "bezahlt" },
      { objektId: "1063", rechnungsnr: "R-2026-0951", datum: "2026-11-02", caseRef: "F-2610-044", ruleKey: "6.1", betragCent: 16250, status: "gestellt" },
    ]);
  });

  it("BOM, Windows-Zeilenenden, ohne Kopfzeile, § vor der Nummer, Anführungszeichen", () => {
    const r = parseErpCsv('﻿1085;"R-1;A";1.2.2026;F-1;§ 5.4;1.234,50;Bezahlt\r\n');
    expect(r.lines[0]).toMatchObject({ rechnungsnr: "R-1;A", datum: "2026-02-01", ruleKey: "5.4", betragCent: 123450, status: "bezahlt" });
  });

  it("meldet fehlerhafte Zeilen einzeln und übernimmt den Rest", () => {
    const r = parseErpCsv(`${briefing}1085;R-X;31.02.2026;F-1;5.4;85,00;bezahlt\n1085;R-Y;01.03.2026;F-1;5.4;viel;bezahlt\n1085;R-Z;01.03.2026\n;R-W;01.03.2026;F-1;5.4;1;x`);
    expect(r.lines).toHaveLength(3);
    expect(r.fehler).toEqual([
      "Zeile 5: Datum „31.02.2026“ ungültig",
      "Zeile 6: Betrag „viel“ ungültig",
      "Zeile 7: 3 statt 7 Spalten",
      "Zeile 8: Pflichtfeld leer",
    ]);
  });
});

describe("parseGermanDate", () => {
  it.each([
    ["14.10.2026", "2026-10-14"],
    ["1.2.2026", "2026-02-01"],
    ["2026-11-28", "2026-11-28"],
    ["29.02.2026", null],
    ["14/10/2026", null],
  ])("%s → %s", (s, d) => expect(parseGermanDate(s)).toBe(d));
});
