import { describe, expect, it } from "vitest";
import { highlight } from "./highlight";

const text = "5.4 Ortstermine außerhalb der\nRegelbetreuung: 85,00 € netto je Termin.\n5.6 Für sonstige Mehrarbeit nach Absprache.";

describe("highlight", () => {
  it("markiert Zitate trotz Zeilenumbruch und behält den Rest", () => {
    const segs = highlight(text, [
      { ruleKey: "5.4", text: "Ortstermine außerhalb der Regelbetreuung: 85,00 € netto je Termin.", art: "regel" },
      { ruleKey: "5.6", text: "Für sonstige Mehrarbeit nach Absprache.", art: "gesperrt" },
    ]);
    expect(segs.map((s) => [s.text, s.mark?.art ?? null])).toEqual([
      ["5.4 ", null],
      ["Ortstermine außerhalb der\nRegelbetreuung: 85,00 € netto je Termin.", "regel"],
      ["\n5.6 ", null],
      ["Für sonstige Mehrarbeit nach Absprache.", "gesperrt"],
    ]);
    expect(segs.map((s) => s.text).join("")).toBe(text);
  });

  it("nicht gefundene, leere und überlappende Zitate bleiben unmarkiert", () => {
    const segs = highlight(text, [
      { ruleKey: "x", text: "steht nicht drin", art: "regel" },
      { ruleKey: "y", text: "   ", art: "regel" },
      { ruleKey: "5.4", text: "Ortstermine außerhalb", art: "regel" },
      { ruleKey: "5.4b", text: "außerhalb der Regelbetreuung", art: "regel" },
    ]);
    expect(segs.filter((s) => s.mark).map((s) => s.mark!.ruleKey)).toEqual(["5.4"]);
  });

  it("Sonderzeichen im Zitat (Klammern, Punkte) werden wörtlich gesucht", () => {
    expect(highlight("Satz (a) gilt.", [{ ruleKey: "1", text: "(a) gilt.", art: "regel" }])[1].text).toBe("(a) gilt.");
  });
});
