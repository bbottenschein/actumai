import { describe, expect, it } from "vitest";
import { naechsterSchritt, quarterOf, quarterStats, stufen } from "./logic";

describe("quarterOf", () => {
  it.each([
    ["2026-11-29", 4, "2026-10-01", "2026-12-31"],
    ["2026-01-01", 1, "2026-01-01", "2026-03-31"],
    ["2026-06-30", 2, "2026-04-01", "2026-06-30"],
    ["2024-08-15", 3, "2024-07-01", "2024-09-30"],
  ])("%s → Q%i", (d, q, von, bis) => expect(quarterOf(d)).toMatchObject({ q, von, bis }));
});

describe("quarterStats", () => {
  it("summiert Freigaben im Quartal und den Stand danach", () => {
    const s = quarterStats(
      [
        { status: "exportiert", summeCent: 43040, freigegebenAm: "2026-11-06T10:00:00Z" },
        { status: "rechnung_gestellt", summeCent: 28500, freigegebenAm: "2026-10-20T10:00:00Z" },
        { status: "bezahlt", summeCent: 16250, freigegebenAm: "2026-10-02T10:00:00Z" },
        { status: "freigegeben", summeCent: 4900, freigegebenAm: "2026-11-28T10:00:00Z" },
        { status: "bezahlt", summeCent: 9999, freigegebenAm: "2026-09-30T10:00:00Z" }, // Vorquartal
        { status: "neu", summeCent: 1000, freigegebenAm: null },
      ],
      "2026-11-29",
    );
    expect(s).toEqual({ freigegebenCent: 92690, rechnungGestelltCent: 44750, bezahltCent: 16250 });
  });
});

describe("stufen", () => {
  it("markiert erreichte und aktuelle Stufe", () => {
    expect(stufen("exportiert").map((s) => [s.titel, s.erreicht, s.aktuell])).toEqual([
      ["Erkannt", true, false],
      ["Freigegeben", true, false],
      ["Exportiert", true, true],
      ["Rechnung gestellt", false, false],
      ["Bezahlt", false, false],
    ]);
    expect(stufen("neu").filter((s) => s.erreicht).map((s) => s.titel)).toEqual(["Erkannt"]);
    expect(stufen("bezahlt").every((s) => s.erreicht)).toBe(true);
  });
});

describe("naechsterSchritt", () => {
  it("Rechnung erst nach Export, Zahlung erst nach Rechnung", () => {
    expect(naechsterSchritt("freigegeben")).toBeNull();
    expect(naechsterSchritt("exportiert")).toBe("rechnung_gestellt");
    expect(naechsterSchritt("rechnung_gestellt")).toBe("bezahlt");
    expect(naechsterSchritt("bezahlt")).toBeNull();
  });
});
