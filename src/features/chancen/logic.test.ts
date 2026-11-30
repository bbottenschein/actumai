import { describe, expect, it } from "vitest";
import { betragText, computeKpis, freigabeMoeglich, nachweis, rechenweg } from "./logic";

const ok = (key: string) => ({ key, titel: key, ok: true, detail: "" });
const bad = (key: string) => ({ key, titel: key, ok: false, detail: "" });
const alle = ["weg", "vertrag", "beleg", "zeit", "abgerechnet"].map(ok);

describe("computeKpis (PLAN F12)", () => {
  it("offen = neu + in Prüfung + wartet, freigegeben im laufenden Monat", () => {
    const k = computeKpis(
      [
        { status: "neu", summeCent: 43040, freigegebenAm: null },
        { status: "in_pruefung", summeCent: 28500, freigegebenAm: null },
        { status: "wartet", summeCent: 0, freigegebenAm: null },
        { status: "wartet", summeCent: 13400, freigegebenAm: null },
        { status: "freigegeben", summeCent: 16250, freigegebenAm: "2026-11-20T10:00:00.000Z" },
        { status: "exportiert", summeCent: 43040, freigegebenAm: "2026-11-06T10:00:00.000Z" },
        { status: "bezahlt", summeCent: 9900, freigegebenAm: "2026-10-30T10:00:00.000Z" },
        { status: "verworfen", summeCent: 0, freigegebenAm: null },
      ],
      "2026-11",
    );
    expect(k).toEqual({ offen: 4, vorgeschlagenCent: 84940, fehlenderNachweis: 2, freigegebenMonatCent: 59290 });
  });
});

describe("nachweis", () => {
  it("benennt, was fehlt", () => {
    expect(nachweis("neu", alle)).toEqual({ label: "vollständig", tone: "ok" });
    expect(nachweis("wartet", alle).label).toBe("Zeit fehlt");
    expect(nachweis("neu", [...alle.slice(0, 2), bad("beleg")]).label).toBe("bitte prüfen");
    expect(nachweis("neu", [bad("vertrag")]).label).toBe("Vertrag ungültig");
    expect(nachweis("neu", [bad("weg")]).label).toBe("WEG unklar");
    expect(nachweis("verworfen", []).label).toBe("bereits berechnet");
    expect(nachweis("verworfen", [], true).label).toBe("von Hand verworfen");
  });
});

describe("betragText (PLAN F4)", () => {
  it("Summe, offen oder Teilbetrag", () => {
    expect(betragText("neu", 43040)).toBe("430,40 €");
    expect(betragText("wartet", 0)).toBe("offen");
    expect(betragText("wartet", 13400)).toBe("134,00 € + Zeit offen");
    expect(betragText("verworfen", 0)).toBe("–");
  });
});

describe("rechenweg", () => {
  it("Zeit und Pauschale", () => {
    expect(rechenweg({ einheit: "h", minuten: 228, mengeMilli: 3800, satzCent: 7800, betragCent: 29640 })).toBe(
      "228 Min. = 3,8 h × 78,00 € = 296,40 €",
    );
    expect(rechenweg({ einheit: "Stk.", minuten: null, mengeMilli: 1000, satzCent: 8500, betragCent: 8500 })).toBe(
      "1 × 85,00 € = 85,00 €",
    );
  });
});

describe("freigabeMoeglich (Briefing 5.6)", () => {
  it("nur offene Funde mit Positionen und allen Prüfschritten", () => {
    expect(freigabeMoeglich("neu", alle, 3)).toBe(true);
    expect(freigabeMoeglich("in_pruefung", alle, 3)).toBe(true);
    expect(freigabeMoeglich("wartet", alle, 2)).toBe(false);
    expect(freigabeMoeglich("neu", [...alle.slice(0, 4), bad("abgerechnet")], 3)).toBe(false);
    expect(freigabeMoeglich("neu", alle, 0)).toBe(false);
    expect(freigabeMoeglich("neu", [], 3)).toBe(false);
    expect(freigabeMoeglich("freigegeben", alle, 3)).toBe(false);
  });
});
