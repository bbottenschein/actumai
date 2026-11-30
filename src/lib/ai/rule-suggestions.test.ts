import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import expected from "../../../fixtures/expected_rules_sonnenhof12.json";
import { mockSuggestions, sanitizeSuggestions, type Suggestion, SuggestionsSchema } from "./rule-suggestions";

const vertrag = readFileSync("fixtures/contracts/sonnenhof12_v2.txt", "utf8");
const soll = expected.rules as Suggestion[];

describe("Fixture", () => {
  it("passt zum Ausgabe-Schema der KI", () => {
    expect(SuggestionsSchema.safeParse({ regeln: soll }).success).toBe(true);
  });
});

describe("mockSuggestions", () => {
  it("erkennt den Beispielvertrag, auch mit anderem Zeilenumbruch", () => {
    expect(mockSuggestions(vertrag)).toHaveLength(4);
    expect(mockSuggestions(vertrag.replace(/ /g, "\n"))).toHaveLength(4);
  });
  it("kennt andere Verträge nicht", () => {
    expect(mockSuggestions("§ 7 Sondervergütung: Ortstermin 90 € je Termin.")).toBeNull();
  });
});

describe("sanitizeSuggestions", () => {
  it("übernimmt die erwarteten Sonnenhof-Regeln unverändert", () => {
    const { rules, verworfen } = sanitizeSuggestions(soll, vertrag);
    expect(verworfen).toEqual([]);
    expect(rules.map((r) => [r.ruleKey, r.typ, r.triggerMin, r.basis, r.satzCent, r.betragCent, r.kategorie, r.status])).toEqual([
      ["5.3", "zeit", 60, "gesamt", 7800, null, "schaden", "vorgeschlagen"],
      ["5.4", "pauschale", null, null, null, 8500, "ortstermin", "vorgeschlagen"],
      ["5.5", "pauschale", null, null, null, 4900, "beirat", "vorgeschlagen"],
      ["5.6", null, null, null, null, null, null, "gesperrt"],
    ]);
    expect(rules[3].sperrgrund).toContain("Kein fester Satz");
  });

  it("verwirft erfundene Zitate", () => {
    const erfunden = { ...soll[1], rule_key: "5.9", quelle_klausel_text: "Ortstermine am Wochenende: 120,00 € je Termin." };
    const { rules, verworfen } = sanitizeSuggestions([erfunden], vertrag);
    expect(rules).toEqual([]);
    expect(verworfen).toEqual(["§ 5.9: Zitat steht so nicht im Vertrag"]);
  });

  it("entfernt die Klausel-Nummer am Zitatanfang und „§“ in der Nummer", () => {
    const mitNummer = { ...soll[1], rule_key: "§ 5.4", quelle_klausel_text: `5.4 ${soll[1].quelle_klausel_text}` };
    const { rules } = sanitizeSuggestions([mitNummer], vertrag);
    expect(rules[0].ruleKey).toBe("5.4");
    expect(rules[0].quelleKlauselText).toBe(soll[1].quelle_klausel_text);
  });

  it("sperrt unvollständige Vorschläge statt sie zu übernehmen", () => {
    const ohneBetrag = { ...soll[1], betrag_cent: null };
    const { rules } = sanitizeSuggestions([ohneBetrag], vertrag);
    expect(rules[0]).toMatchObject({ status: "gesperrt", betragCent: null, typ: null });
  });

  it("leert Felder, die zum Typ nicht passen", () => {
    const gemischt = { ...soll[0], betrag_cent: 999 };
    expect(sanitizeSuggestions([gemischt], vertrag).rules[0].betragCent).toBeNull();
  });

  it("verwirft Doubletten und negative Zahlen", () => {
    const { rules, verworfen } = sanitizeSuggestions([soll[1], soll[1], { ...soll[2], betrag_cent: -1 }], vertrag);
    expect(rules).toHaveLength(1);
    expect(verworfen).toEqual(["§ 5.4: doppelt oder ohne Nummer", "§ 5.5: unplausible Zahl"]);
  });
});
