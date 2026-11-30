/**
 * Die 12 Pflicht-Tests aus dem Briefing (Abschnitt 9).
 */
import { describe, expect, it } from "vitest";
import { evaluateCase } from "../evaluate";
import { type ExportPosition, planExport } from "../export";
import { zeitBetragCent } from "../money";
import type { EngineResult } from "../types";
import { aktivitaeten, leitfall, r53, r55, r56, zeitHuber } from "./leitfall";

function fund(result: EngineResult) {
  if (result.kind !== "fund") throw new Error(`erwartet Fund, bekommen: ${result.kind} (${result.grund})`);
  return result;
}

const step = (r: ReturnType<typeof fund>, key: string) => r.pruefschritte.find((s) => s.key === key)!;

describe("Briefing-Tests (Abschnitt 9)", () => {
  it("1 · Leitfall: 228 Minuten → genau 3 Positionen, Summe 43.040 Cent", () => {
    const r = fund(evaluateCase(leitfall()));
    expect(r.status).toBe("neu");
    expect(r.positions.map((p) => [p.ruleKey, p.mengeMilli, p.satzCent, p.betragCent])).toEqual([
      ["5.3", 3800, 7800, 29640],
      ["5.4", 1000, 8500, 8500],
      ["5.5", 1000, 4900, 4900],
    ]);
    expect(r.summeCent).toBe(43040);
    expect(r.pruefschritte.every((s) => s.ok)).toBe(true);
    expect(r.freigabeMoeglich).toBe(true);
  });

  it("2 · Schwelle nicht erreicht: 48 Minuten → nur 85 € + 49 € = 13.400 Cent", () => {
    const r = fund(evaluateCase(leitfall({ timeEntries: [{ ...zeitHuber, minuten: 48 }] })));
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.4", "5.5"]);
    expect(r.summeCent).toBe(13400);
    expect(r.status).toBe("neu");
    expect(step(r, "zeit").ok).toBe(true);
    expect(step(r, "zeit").detail).toContain("nicht überschritten");
  });

  it("3 · Basis Überschreitung: (228 − 60) × 78 € / 60 = 218,40 €", () => {
    const rules = [{ ...r53, basis: "ueberschreitung" as const }, ...leitfall().rules.slice(1)];
    const r = fund(evaluateCase(leitfall({ rules })));
    const zeit = r.positions.find((p) => p.ruleKey === "5.3")!;
    expect(zeit.minuten).toBe(168);
    expect(zeit.mengeMilli).toBe(2800);
    expect(zeit.betragCent).toBe(21840);
  });

  it("4 · Kein Zeiteintrag: keine Zeitposition, wartet (zeit_fehlt), Pauschalen bleiben", () => {
    const r = fund(evaluateCase(leitfall({ timeEntries: [] })));
    expect(r.status).toBe("wartet");
    expect(r.wartegrund).toBe("zeit_fehlt");
    expect(r.zeitOffen).toBe(true);
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.4", "5.5"]);
    expect(r.summeCent).toBe(13400);
    expect(r.freigabeMoeglich).toBe(false);
  });

  it("5 · Unbestätigte Regel: § 5.5 nur vorgeschlagen → keine Beiratsposition", () => {
    const rules = leitfall().rules.map((x) => (x.id === r55.id ? { ...x, status: "vorgeschlagen" as const } : x));
    const r = fund(evaluateCase(leitfall({ rules })));
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.3", "5.4"]);
    expect(r.summeCent).toBe(29640 + 8500);
  });

  it("6 · Gesperrte Regel: § 5.6 erzeugt nie eine Position – auch nicht mit Typ und Betrag", () => {
    const gesperrt = { ...r56, typ: "pauschale" as const, kategorie: "schaden" as const, betragCent: 10000 };
    const rules = leitfall().rules.map((x) => (x.id === r56.id ? gesperrt : x));
    const r = fund(evaluateCase(leitfall({ rules })));
    expect(r.positions.some((p) => p.ruleKey === "5.6")).toBe(false);
    expect(r.summeCent).toBe(43040);
  });

  it("7 · Anderer Vorgang: Aktivität 14 (Hausgeld) beeinflusst den Fall nicht", () => {
    const ohne = fund(evaluateCase(leitfall({ activities: aktivitaeten().slice(0, 13) })));
    const mit = fund(evaluateCase(leitfall()));
    expect(mit.positions).toEqual(ohne.positions);
    expect(step(mit, "beleg").detail).toBe("13 Quellen, Termin durchgeführt");
    // Auch wenn sie (fälschlich) den Vorgang trüge: anderer_vorgang zählt nie.
    const acts = aktivitaeten();
    acts[13] = { ...acts[13], caseId: "F-2611-048", flags: { durchgefuehrt: true }, quelle: "kalender" };
    expect(fund(evaluateCase(leitfall({ activities: acts }))).summeCent).toBe(43040);
  });

  it("8 · Termin nicht durchgeführt → keine Ortstermin-Pauschale", () => {
    const acts = aktivitaeten();
    acts[6] = { ...acts[6], flags: { durchgefuehrt: false } };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.3", "5.5"]);
    expect(step(r, "beleg").detail).toContain("Termin nicht durchgeführt");
  });

  it("9 · Bereits berechnet: Lindenhof 5 → verworfen mit Rechnungsnummer im Grund", () => {
    const input = leitfall({
      fall: { id: "F-2610-031", mandateId: "m-1048", kategorie: "ortstermin", mandatLabel: "Lindenhof 5 (Objekt-ID 1085)" },
      activities: [
        {
          id: "lh-1",
          quelle: "kalender",
          datum: "2026-10-13",
          zeitpunkt: "2026-10-13T10:00:00+02:00",
          mandateId: "m-1048",
          caseId: "F-2610-031",
          sicherheit: "sicher",
          flags: { durchgefuehrt: true },
        },
      ],
      timeEntries: [],
      invoiceLines: [{ rechnungsnr: "R-2026-0912", datum: "2026-10-14", caseRef: "F-2610-031", ruleKey: "5.4" }],
    });
    const r = fund(evaluateCase(input));
    expect(r.status).toBe("verworfen");
    expect(r.verwurfsgrund).toBe("bereits berechnet (Rechnung R-2026-0912)");
    expect(r.positions).toEqual([]);
    expect(r.freigabeMoeglich).toBe(false);
  });

  it("10 · Vertrag nicht gültig: Aktivität nach gueltig_bis → Regel greift nicht, Prüfschritt 2 rot, Freigabe gesperrt", () => {
    const acts = aktivitaeten();
    // Ein zweiter Ortstermin im Januar 2028 – nach Vertragsende 31.12.2027.
    acts.push({ ...acts[6], id: "a-spaet", datum: "2028-01-12", zeitpunkt: "2028-01-12T10:00:00+01:00" });
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.positions.filter((p) => p.ruleKey === "5.4")).toHaveLength(1);
    expect(r.summeCent).toBe(43040);
    expect(step(r, "vertrag").ok).toBe(false);
    expect(step(r, "vertrag").detail).toContain("12.01.2028");
    expect(r.freigabeMoeglich).toBe(false);
  });

  it("11 · Doppelexport: Position mit export_id erneut exportieren → Fehler", () => {
    const pos: ExportPosition = {
      referenz: "CH-4187-1",
      mandat: "1048 Sonnenhof 12",
      vorgang: "F-2611-048",
      bezeichnung: "Schadenskoordination",
      ruleKey: "5.3",
      mengeMilli: 3800,
      satzCent: 7800,
      betragCent: 29640,
      exportId: null,
    };
    expect(planExport([pos]).ok).toBe(true);
    const again = planExport([{ ...pos, exportId: 12, exportDatum: "07.11.2026" }]);
    expect(again).toEqual({
      ok: false,
      error: "Doppelversand verhindert: CH-4187-1 wurde bereits mit Export #12 am 07.11.2026 exportiert.",
    });
  });

  it("12 · Rundung: 7 Minuten × 78 €/h → 9,10 € (kaufmännisch, Integer-Cent)", () => {
    expect(zeitBetragCent(7, 7800)).toBe(910);
    // Grenzfälle kaufmännischer Rundung: 0,5 Cent wird aufgerundet.
    expect(zeitBetragCent(1, 3)).toBe(0); // 0,05 Cent
    expect(zeitBetragCent(1, 30)).toBe(1); // 0,5 Cent → 1
    expect(zeitBetragCent(1, 29)).toBe(0); // 0,48 Cent → 0
    const r = fund(evaluateCase(leitfall({ timeEntries: [{ ...zeitHuber, minuten: 67 }] })));
    expect(r.positions[0].betragCent).toBe(8710); // 67 × 7800 / 60 = 8710
  });
});
