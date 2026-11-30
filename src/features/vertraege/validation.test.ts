import { describe, expect, it } from "vitest";
import { contractStatusFor, overlaps, parseContractMeta, parseMandateForm } from "./validation";

function fd(values: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

const sonnenhof = {
  wegName: "Sonnenhof 12",
  objektId: "1048",
  adresse: "Sonnenhof 12, 93047 Regensburg",
  aliase: "WEG Sonnenhof, Haus 12; Sonnenhof 12",
  einheiten: "48",
  grundhonorar: "29,00",
  verantwortlich: "",
};

describe("parseMandateForm", () => {
  it("wandelt Aliase, Einheiten und Honorar um", () => {
    const r = parseMandateForm(fd(sonnenhof));
    expect(r.success && r.data).toEqual({
      wegName: "Sonnenhof 12",
      objektId: "1048",
      adresse: "Sonnenhof 12, 93047 Regensburg",
      aliase: ["WEG Sonnenhof", "Haus 12", "Sonnenhof 12"],
      einheiten: 48,
      grundhonorar: 2900,
      verantwortlich: null,
    });
  });

  it("verständliche Fehler", () => {
    const err = (v: Record<string, string>) => {
      const r = parseMandateForm(fd({ ...sonnenhof, ...v }));
      return r.success ? null : r.error.issues[0].message;
    };
    expect(err({ wegName: "" })).toBe("Bitte den Namen der WEG angeben.");
    expect(err({ objektId: "10 48" })).toBe("Objekt-Nummer: nur Buchstaben, Ziffern und Bindestrich.");
    expect(err({ einheiten: "4,5" })).toBe("Einheiten: bitte eine ganze Zahl eingeben.");
    expect(err({ grundhonorar: "viel" })).toBe("Grundhonorar: bitte einen Betrag wie „29,00“ eingeben.");
    expect(err({ verantwortlich: "keine-uuid" })).toBe("Unbekannte Person.");
  });
});

describe("parseContractMeta", () => {
  it("Laufzeit und Version", () => {
    const r = parseContractMeta(fd({ version: "2", gueltigVon: "2025-01-01", gueltigBis: "2027-12-31", text: "x" }));
    expect(r.success && r.data).toEqual({ version: 2, gueltigVon: "2025-01-01", gueltigBis: "2027-12-31", text: "x" });
  });
  it("unbefristet und Prüfung der Reihenfolge", () => {
    const ok = parseContractMeta(fd({ version: "", gueltigVon: "2025-01-01", gueltigBis: "", text: "" }));
    expect(ok.success && ok.data.gueltigBis).toBeNull();
    const bad = parseContractMeta(fd({ version: "1", gueltigVon: "2025-01-01", gueltigBis: "2024-12-31", text: "" }));
    expect(bad.success ? null : bad.error.issues[0].message).toBe("„Gültig bis“ liegt vor „gültig von“.");
  });
});

describe("contractStatusFor", () => {
  it("geprüft erst ohne offene Vorschläge", () => {
    expect(contractStatusFor([])).toBe("hochgeladen");
    expect(contractStatusFor(["bestaetigt", "vorgeschlagen"])).toBe("hochgeladen");
    expect(contractStatusFor(["bestaetigt", "gesperrt"])).toBe("geprueft");
  });
});

describe("overlaps", () => {
  it("erkennt überlappende Laufzeiten", () => {
    const v1 = { gueltigVon: "2022-01-01", gueltigBis: "2024-12-31" };
    const v2 = { gueltigVon: "2025-01-01", gueltigBis: "2027-12-31" };
    expect(overlaps(v1, v2)).toBe(false);
    expect(overlaps(v2, { gueltigVon: "2027-06-01", gueltigBis: null })).toBe(true);
  });
});
