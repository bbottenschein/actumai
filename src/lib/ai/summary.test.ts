import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("./call", () => ({ structuredCall: vi.fn() }));
const { mockSummary } = await import("./summary");

describe("mockSummary", () => {
  it("Leitfall: fester Text aus dem Briefing", () => {
    expect(mockSummary("F-2611-048", "x", [])).toContain("Geplatzte Steigleitung im Keller");
  });
  it("sonst Aufzählung nach Quelle mit Zeitraum", () => {
    const acts = [
      { quelle: "email", datum: "2026-11-03", betreff: "A", text: "" },
      { quelle: "email", datum: "2026-11-04", betreff: "B", text: "" },
      { quelle: "kalender", datum: "2026-11-05", betreff: "Ortstermin", text: "" },
    ];
    expect(mockSummary("F-1", "Sturmschaden", acts)).toBe(
      "Sturmschaden: 2 E-Mails, 1 Termin vom 03.11. bis 05.11.2026. Zuletzt: „Ortstermin“.",
    );
    expect(mockSummary("F-1", "Leer", [])).toBe("Leer: noch keine zugeordneten Aktivitäten.");
  });
});
