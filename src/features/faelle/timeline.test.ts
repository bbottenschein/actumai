import { describe, expect, it } from "vitest";
import { type TimelineActivity, timelineFor } from "./timeline";

let n = 0;
const a = (datum: string, quelle: string, caseId: string | null, sicherheit = "sicher"): TimelineActivity => {
  n += 1;
  return { id: `a${n}`, quelle, datum, zeitpunktIso: `${datum}T${String(8 + n).padStart(2, "0")}:00`, caseId, sicherheit };
};

describe("timelineFor", () => {
  it("bündelt aufeinanderfolgende sichere Mails desselben Vorgangs", () => {
    const acts = [
      a("2026-11-03", "email", "F1"),
      a("2026-11-03", "telefon", "F1"),
      a("2026-11-03", "email", "F1"),
      a("2026-11-03", "email", "F1"),
      a("2026-11-03", "email", "F1"),
      a("2026-11-04", "protokoll", "F1", "pruefen"),
      a("2026-11-06", "email", null, "anderer_vorgang"),
    ];
    const t = timelineFor("F1", "2026-11-03", acts);
    expect(t.map((e) => [e.erste.quelle, e.weitere.length, e.eigen])).toEqual([
      ["email", 0, true],
      ["telefon", 0, true],
      ["email", 2, true],
      ["protokoll", 0, true],
      ["email", 0, false],
    ]);
  });

  it("zeigt fremde Aktivitäten nur im 14-Tage-Fenster, eigene immer", () => {
    const acts = [
      a("2026-10-30", "email", null, "anderer_vorgang"),
      a("2026-11-17", "email", null, "offen"),
      a("2026-11-18", "email", null, "offen"),
      a("2026-12-20", "kalender", "F1"),
    ];
    expect(timelineFor("F1", "2026-11-03", acts).map((e) => e.erste.datum)).toEqual(["2026-11-17", "2026-12-20"]);
  });

  it("„bitte prüfen“ wird nie in ein Bündel versteckt", () => {
    const acts = [a("2026-11-03", "email", "F1"), a("2026-11-03", "email", "F1", "pruefen")];
    expect(timelineFor("F1", "2026-11-03", acts)).toHaveLength(2);
  });
});
