import { describe, expect, it } from "vitest";
import fixture from "../../../fixtures/activities/sonnenhof12.json";
import {
  type AssignActivity,
  type AssignCase,
  type AssignMandate,
  assignHeuristic,
  guessKategorie,
  validateAssignments,
} from "./assign-core";

const sonnenhof: AssignMandate = {
  id: "m-1048",
  wegName: "Sonnenhof 12",
  adresse: "Sonnenhof 12, 93047 Regensburg",
  aliase: ["WEG Sonnenhof", "Haus 12"],
};
const parkterrassen: AssignMandate = { id: "m-1052", wegName: "Parkterrassen 8", adresse: "Parkterrassen 8", aliase: [] };
const fall: AssignCase = {
  id: fixture.vorgang.id,
  mandateId: sonnenhof.id,
  titel: fixture.vorgang.titel,
  kategorie: "schaden",
  schluesselwoerter: fixture.vorgang.schluesselwoerter,
  schadennummern: fixture.vorgang.schadennummern,
};
const acts: AssignActivity[] = fixture.aktivitaeten.map((a) => ({
  id: `a-${a.nr}`,
  quelle: a.quelle,
  zeitpunkt: a.zeitpunkt,
  absender: a.absender,
  empfaenger: a.empfaenger,
  betreff: a.betreff,
  text: a.text,
}));

describe("assignHeuristic (Mock) mit dem Leitfall", () => {
  const result = assignHeuristic(acts, [sonnenhof, parkterrassen], [fall]);

  it("trifft alle 14 erwarteten Zuordnungen (Vorgang und Sicherheit)", () => {
    expect(result.map((r) => [r.caseId, r.sicherheit])).toEqual(
      fixture.aktivitaeten.map((a) => [a.erwartet.vorgang, a.erwartet.sicherheit]),
    );
  });

  it("begründet nachvollziehbar", () => {
    expect(result[0].grund).toBe("Adresse „Sonnenhof 12“ und Stichwort „Keller“");
    expect(result[2].grund).toBe("Schadennummer LW-2026-118833");
    expect(result[7].grund).toBe("nur Stichwort „Wasserschaden“ im Text, keine Adresse");
    expect(result[13]).toMatchObject({ mandateId: sonnenhof.id, caseId: null, sicherheit: "anderer_vorgang" });
  });
});

describe("assignHeuristic: weitere Fälle", () => {
  const base = { id: "x", quelle: "email", zeitpunkt: "2026-11-10T10:00", absender: "", empfaenger: "" };

  it("WEG erkannt, kein Vorgang → offen mit Vorschlag für neuen Vorgang", () => {
    const [r] = assignHeuristic(
      [{ ...base, betreff: "Einladung zusätzliche Eigentümerversammlung", text: "Parkterrassen 8: Termin am 20.11." }],
      [sonnenhof, parkterrassen],
      [fall],
    );
    expect(r).toMatchObject({
      mandateId: parkterrassen.id,
      caseId: null,
      sicherheit: "offen",
      neuerVorgang: { titel: "Einladung zusätzliche Eigentümerversammlung", kategorie: "etv" },
    });
  });

  it("nichts erkennbar → offen ohne WEG", () => {
    const [r] = assignHeuristic([{ ...base, betreff: "Newsletter", text: "Angebote der Woche" }], [sonnenhof], [fall]);
    expect(r).toMatchObject({ mandateId: null, caseId: null, sicherheit: "offen", neuerVorgang: null });
  });

  it("zwei WEGs im Text → keine eindeutige WEG", () => {
    const [r] = assignHeuristic(
      [{ ...base, betreff: "Rundschreiben", text: "An Sonnenhof 12 und Parkterrassen 8" }],
      [sonnenhof, parkterrassen],
      [fall],
    );
    expect(r.mandateId).toBeNull();
  });
});

describe("guessKategorie", () => {
  it.each([
    ["Mahnlauf Sonderumlage", "mahnwesen"],
    ["Zusätzliche Eigentümerversammlung", "etv"],
    ["Beiratssitzung", "beirat"],
    ["Ortstermin Feuchtigkeit", "ortstermin"],
    ["Sturmschaden Dach", "schaden"],
  ])("%s → %s", (text, kat) => expect(guessKategorie(text)).toBe(kat));
});

describe("validateAssignments (Live-KI)", () => {
  const out = (z: Record<string, unknown>) => ({
    zuordnungen: [
      { activity_id: "a-1", mandate_id: null, case_id: null, sicherheit: "offen", grund: "g", neuer_vorgang: null, ...z },
    ],
  });
  const run = (z: Record<string, unknown>) =>
    validateAssignments(out(z) as never, [acts[0]], [sonnenhof, parkterrassen], [fall])[0];

  it("übernimmt gültige Zuordnungen und leitet die WEG vom Vorgang ab", () => {
    expect(run({ case_id: fall.id, sicherheit: "sicher" })).toMatchObject({ mandateId: sonnenhof.id, caseId: fall.id, sicherheit: "sicher" });
  });

  it("verwirft erfundene IDs und widersprüchliche WEG", () => {
    expect(run({ case_id: "F-9999-999" }).grund).toBe("Die KI nannte einen unbekannten Vorgang.");
    expect(run({ mandate_id: "m-erfunden" }).grund).toBe("Die KI nannte eine unbekannte WEG.");
    expect(run({ mandate_id: parkterrassen.id, case_id: fall.id }).grund).toBe("Vorgang und WEG passen nicht zusammen.");
  });

  it("fehlende Aktivität bleibt offen, Vorschlag nur mit WEG", () => {
    expect(validateAssignments({ zuordnungen: [] }, [acts[0]], [sonnenhof], [fall])[0].sicherheit).toBe("offen");
    expect(run({ neuer_vorgang: { titel: "X", kategorie: "schaden" } }).neuerVorgang).toBeNull();
    expect(run({ mandate_id: sonnenhof.id, neuer_vorgang: { titel: "X", kategorie: "schaden" } }).neuerVorgang).toMatchObject({ titel: "X" });
  });

  it("„anderer_vorgang“ bleibt ohne Vorgang", () => {
    expect(run({ mandate_id: sonnenhof.id, sicherheit: "anderer_vorgang" })).toMatchObject({ caseId: null, sicherheit: "anderer_vorgang" });
  });
});
