import { describe, expect, it } from "vitest";
import { nextCaseId, parseActivityForm, parseCaseForm } from "./validation";

const fd = (v: Record<string, string>) => {
  const f = new FormData();
  for (const [k, x] of Object.entries(v)) f.set(k, x);
  return f;
};

describe("nextCaseId", () => {
  it("F-JJMM-NNN je Monat fortlaufend", () => {
    expect(nextCaseId("2026-11-03", [])).toBe("F-2611-001");
    expect(nextCaseId("2026-11-20", ["F-2611-048", "F-2611-007", "F-2610-031"])).toBe("F-2611-049");
    expect(nextCaseId("2027-01-02", ["F-2611-048"])).toBe("F-2701-001");
  });
});

describe("parseCaseForm", () => {
  const ok = {
    mandateId: "8b0c7e0e-1f0a-4c3e-9d8f-2a6b5c4d3e21",
    titel: "Leitungswasserschaden Keller",
    kategorie: "schaden",
    eroeffnetAm: "2026-11-03",
    verantwortlich: "M. Huber",
    schluesselwoerter: "Wasserschaden, Keller; Leitung",
    schadennummern: "LW-2026-118833",
  };
  it("Listen werden aufgeteilt", () => {
    const r = parseCaseForm(fd(ok));
    expect(r.success && r.data.schluesselwoerter).toEqual(["Wasserschaden", "Keller", "Leitung"]);
    expect(r.success && r.data.schadennummern).toEqual(["LW-2026-118833"]);
  });
  it("verständliche Fehler", () => {
    const msg = (v: Record<string, string>) => {
      const r = parseCaseForm(fd({ ...ok, ...v }));
      return r.success ? null : r.error.issues[0].message;
    };
    expect(msg({ mandateId: "" })).toBe("Bitte eine WEG wählen.");
    expect(msg({ kategorie: "x" })).toBe("Bitte eine Kategorie wählen.");
    expect(msg({ titel: "a" })).toBe("Bitte einen Titel angeben.");
  });
});

describe("parseActivityForm", () => {
  const base = { quelle: "kalender", zeitpunkt: "2026-11-04T11:00", betreff: "Ortstermin", text: "", absender: "", empfaenger: "" };
  it("Berliner Ortszeit und nur passende Merkmale", () => {
    const f = fd(base);
    f.set("durchgefuehrt", "on");
    f.set("beiratAusserordentlich", "on");
    const r = parseActivityForm(f);
    expect(r.ok && r.activity.zeitpunkt.toISOString()).toBe("2026-11-04T10:00:00.000Z");
    expect(r.ok && r.activity.flags).toEqual({ durchgefuehrt: true, regelbetreuung: false });
  });
  it("E-Mails haben keine Merkmale; leerer Inhalt und fehlende Zeit werden abgelehnt", () => {
    const r = parseActivityForm(fd({ ...base, quelle: "email" }));
    expect(r.ok && r.activity.flags).toEqual({});
    expect(parseActivityForm(fd({ ...base, betreff: "" }))).toEqual({ ok: false, error: "Bitte einen Betreff oder Text angeben." });
    expect(parseActivityForm(fd({ ...base, zeitpunkt: "" }))).toEqual({ ok: false, error: "Bitte Datum und Uhrzeit angeben." });
  });
});
