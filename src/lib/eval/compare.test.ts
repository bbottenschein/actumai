import { describe, expect, it } from "vitest";
import expected from "../../../fixtures/expected_rules_sonnenhof12.json";
import { compareAssignments, compareRules, type ExpectedRule } from "./compare";

const soll = expected.rules as ExpectedRule[];
const ist = soll.map((r) => ({
  ruleKey: r.rule_key,
  typ: r.typ,
  triggerMin: r.trigger_min,
  basis: r.basis,
  satzCent: r.satz_cent,
  betragCent: r.betrag_cent,
  kategorie: r.kategorie,
  status: r.status,
}));

describe("compareRules", () => {
  it("perfekte Extraktion: 4 von 4, nichts zu korrigieren", () => {
    expect(compareRules(soll, ist)).toMatchObject({ korrekt: 4, gesamt: 4, zuKorrigieren: 0, zusaetzlich: [] });
  });
  it("falsche Basis, fehlende Regel und eine zusätzliche werden gezählt", () => {
    const r = compareRules(soll, [{ ...ist[0], basis: "ueberschreitung", satzCent: 8000 }, ist[1], ist[2], { ...ist[1], ruleKey: "6.1" }]);
    expect(r.korrekt).toBe(2);
    expect(r.checks[0].falscheFelder).toEqual(["Satz", "Basis"]);
    expect(r.checks[3]).toEqual({ ruleKey: "5.6", gefunden: false, falscheFelder: [] });
    expect(r.zuKorrigieren).toBe(2 + 7);
    expect(r.zusaetzlich).toEqual(["6.1"]);
  });
});

describe("compareAssignments", () => {
  it("zählt Vorgang und Sicherheit getrennt", () => {
    const r = compareAssignments(
      [
        { vorgang: "F-1", sicherheit: "sicher" },
        { vorgang: "F-1", sicherheit: "pruefen" },
        { vorgang: null, sicherheit: "anderer_vorgang" },
      ],
      [
        { caseId: "F-1", sicherheit: "sicher" },
        { caseId: "F-1", sicherheit: "sicher" },
        { caseId: "F-1", sicherheit: "sicher" },
      ],
    );
    expect(r).toMatchObject({ richtig: 2, sicherheitRichtig: 1, gesamt: 3 });
  });
});
