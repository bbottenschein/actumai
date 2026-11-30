import { describe, expect, it } from "vitest";
import { confirmBlocker, parseRuleForm, type RuleFields } from "./rule-validation";

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const leer = {
  ruleKey: "5.3",
  bezeichnung: "Schadenskoordination",
  typ: "zeit",
  kategorie: "schaden",
  triggerMin: "60",
  basis: "gesamt",
  satz: "78,00",
  betrag: "",
  bedingungText: "",
  quelleKlauselText: "",
  quelleSeite: "4",
};

describe("parseRuleForm", () => {
  it("Zeitregel mit Satz in Cent", () => {
    const r = parseRuleForm(form(leer));
    expect(r).toMatchObject({ ok: true, rule: { typ: "zeit", triggerMin: 60, satzCent: 7800, betragCent: null, quelleSeite: 4 } });
  });

  it("Pauschale: Zeitfelder werden geleert, „§“ vor der Nummer entfernt", () => {
    const r = parseRuleForm(form({ ...leer, ruleKey: "§ 5.4", typ: "pauschale", kategorie: "ortstermin", betrag: "85" }));
    expect(r).toMatchObject({
      ok: true,
      rule: { ruleKey: "5.4", typ: "pauschale", triggerMin: null, basis: null, satzCent: null, betragCent: 8500 },
    });
  });

  it("verständliche Fehler", () => {
    expect(parseRuleForm(form({ ...leer, satz: "abc" }))).toEqual({
      ok: false,
      error: "Stundensatz: bitte einen Betrag wie „78,00“ eingeben.",
    });
    expect(parseRuleForm(form({ ...leer, triggerMin: "-3" }))).toMatchObject({ ok: false });
    expect(parseRuleForm(form({ ...leer, ruleKey: "" }))).toMatchObject({ ok: false });
  });
});

describe("confirmBlocker", () => {
  const zeit: RuleFields = {
    ruleKey: "5.3",
    bezeichnung: "X",
    typ: "zeit",
    kategorie: "schaden",
    triggerMin: 60,
    basis: "gesamt",
    satzCent: 7800,
    betragCent: null,
    bedingungText: "",
    quelleKlauselText: "",
    quelleSeite: null,
  };
  it("vollständige Regeln sind bestätigbar", () => {
    expect(confirmBlocker(zeit)).toBeNull();
    expect(confirmBlocker({ ...zeit, typ: "pauschale", satzCent: null, betragCent: 8500, kategorie: "ortstermin" })).toBeNull();
  });
  it("nennt, was fehlt", () => {
    expect(confirmBlocker({ ...zeit, typ: null })).toBe("Typ fehlt (Zeit oder Pauschale).");
    expect(confirmBlocker({ ...zeit, kategorie: null })).toBe("Kategorie fehlt.");
    expect(confirmBlocker({ ...zeit, satzCent: null })).toBe("Stundensatz fehlt.");
    expect(confirmBlocker({ ...zeit, basis: null })).toBe("Basis fehlt (gesamter Aufwand oder nur Überschreitung).");
    expect(confirmBlocker({ ...zeit, typ: "pauschale", betragCent: 0 })).toBe("Betrag fehlt.");
  });
});
