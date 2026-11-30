/**
 * Tests für die Entscheidungen aus der Fragerunde (PLAN.md › Entscheidungen F1–F11)
 * und für Lücken, die das Briefing offenlässt.
 */
import { describe, expect, it } from "vitest";
import { evaluateCase } from "../evaluate";
import type { EngineActivity, EngineResult, EngineRule } from "../types";
import { aktivitaeten, FALL, leitfall, MANDAT, r53, r54, r55, vertragV2 } from "./leitfall";

function fund(result: EngineResult) {
  if (result.kind !== "fund") throw new Error(`erwartet Fund, bekommen: ${result.kind}`);
  return result;
}

describe("F1 · Beirat höchstens einmal je Vorgang, Ortstermin je Termin", () => {
  it("zwei Beiratsprotokolle → eine Position (49 €)", () => {
    const acts = aktivitaeten();
    acts.push({ ...acts[7], id: "a-beirat-2", zeitpunkt: "2026-11-05T17:00:00+01:00", datum: "2026-11-05" });
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.positions.filter((p) => p.ruleKey === "5.5")).toHaveLength(1);
    expect(r.summeCent).toBe(43040);
  });

  it("zwei durchgeführte Ortstermine → zwei Positionen (2 × 85 €)", () => {
    const acts = aktivitaeten();
    acts.push({ ...acts[6], id: "a-ort-2", zeitpunkt: "2026-11-05T12:00:00+01:00", datum: "2026-11-05" });
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.positions.filter((p) => p.ruleKey === "5.4")).toHaveLength(2);
    expect(r.summeCent).toBe(43040 + 8500);
  });
});

describe("F2 · Ortstermin in der Regelbetreuung", () => {
  it("Merkmal Regelbetreuung → keine Pauschale", () => {
    const acts = aktivitaeten();
    acts[6] = { ...acts[6], flags: { durchgefuehrt: true, regelbetreuung: true } };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.3", "5.5"]);
  });
});

describe("F3 · Nachträge nach Freigabe/Export", () => {
  const frozenLeitfall = [
    { findingId: "CH-4187", ruleKey: "5.3", typ: "zeit" as const, kategorie: "schaden" as const, activityId: null, exportId: 12 },
    { findingId: "CH-4187", ruleKey: "5.4", typ: "pauschale" as const, kategorie: "ortstermin" as const, activityId: "a-7", exportId: 12 },
    { findingId: "CH-4187", ruleKey: "5.5", typ: "pauschale" as const, kategorie: "beirat" as const, activityId: "a-8", exportId: 12 },
  ];

  it("alles schon exportiert, nichts Neues → verworfen mit Verweis auf den Export", () => {
    const r = fund(evaluateCase(leitfall({ frozen: frozenLeitfall })));
    expect(r.status).toBe("verworfen");
    expect(r.verwurfsgrund).toBe("bereits berechnet (Export #12)");
  });

  it("neuer Ortstermin nach dem Export → neuer Fund nur mit dieser Position", () => {
    const acts = aktivitaeten();
    acts.push({ ...acts[6], id: "a-ort-neu", zeitpunkt: "2026-11-20T10:00:00+01:00", datum: "2026-11-20" });
    const r = fund(evaluateCase(leitfall({ activities: acts, frozen: frozenLeitfall })));
    expect(r.status).toBe("neu");
    expect(r.positions).toHaveLength(1);
    expect(r.positions[0]).toMatchObject({ ruleKey: "5.4", activityId: "a-ort-neu", betragCent: 8500 });
    expect(r.pruefschritte.find((s) => s.key === "abgerechnet")!.detail).toContain("Export #12");
  });

  it("ERP-Rechnung zu einer älteren Fall-Nummer blockiert den neuen Vorgang nicht", () => {
    const r = fund(
      evaluateCase(
        leitfall({ invoiceLines: [{ rechnungsnr: "R-2026-0874", datum: "2026-09-30", caseRef: "F-2609-017", ruleKey: "5.4" }] }),
      ),
    );
    expect(r.summeCent).toBe(43040);
  });

  it("ERP-Rechnung zu diesem Vorgang und § 5.4 → nur diese Position fällt weg", () => {
    const r = fund(
      evaluateCase(
        leitfall({ invoiceLines: [{ rechnungsnr: "R-2026-0999", datum: "2026-11-20", caseRef: FALL, ruleKey: "5.4" }] }),
      ),
    );
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.3", "5.5"]);
    expect(r.status).toBe("neu");
  });
});

describe("F5 · „bitte prüfen“ zählt, sperrt aber die Freigabe", () => {
  it("Beiratsprotokoll nur über den Betreff zugeordnet", () => {
    const acts = aktivitaeten();
    acts[7] = { ...acts[7], sicherheit: "pruefen" };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.summeCent).toBe(43040);
    const beleg = r.pruefschritte.find((s) => s.key === "beleg")!;
    expect(beleg.ok).toBe(false);
    expect(beleg.detail).toContain("bitte prüfen");
    expect(r.freigabeMoeglich).toBe(false);
  });

  it("noch nicht zugeordnete Aktivitäten (offen) zählen nicht", () => {
    const acts = aktivitaeten().map((a): EngineActivity => ({ ...a, sicherheit: "offen" }));
    const r = evaluateCase(leitfall({ activities: acts }));
    expect(r.kind).toBe("nichts");
  });
});

describe("Prüfschritte im Leitfall (Entwurf 04)", () => {
  it("Texte wie im Entwurf", () => {
    const r = fund(evaluateCase(leitfall()));
    expect(r.pruefschritte.map((s) => `${s.titel}: ${s.detail}`)).toEqual([
      "WEG eindeutig: Sonnenhof 12 (Objekt-ID 1048)",
      "Vertrag gültig: gültig am 03.11.–05.11.2026 (Version 2)",
      "Leistung belegt: 13 Quellen, Termin durchgeführt",
      "Zeit bestätigt: 3,8 h (M. Huber · 05.11.), ohne Ortstermin und Beirat",
      "Nicht abgerechnet: keine passende Position im ERP-Export vom 28.11.2026",
    ]);
  });

  it("Aktivität eines anderen Mandats im Vorgang → WEG nicht eindeutig", () => {
    const acts = aktivitaeten();
    acts[0] = { ...acts[0], mandateId: "m-andere" };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.pruefschritte[0].ok).toBe(false);
    expect(r.freigabeMoeglich).toBe(false);
  });
});

describe("Pauschalen je Vorgang (Eigentümerversammlung, Mahnlauf)", () => {
  const etv: EngineRule = {
    ...r54,
    id: "r-4.2",
    ruleKey: "4.2",
    bezeichnung: "Zusätzliche Eigentümerversammlung",
    betragCent: 28500,
    kategorie: "etv",
  };
  const acts = (n: number): EngineActivity[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `etv-${i}`,
      quelle: i === 0 ? "kalender" : "protokoll",
      datum: "2026-11-10",
      zeitpunkt: `2026-11-10T1${i}:00:00+01:00`,
      mandateId: MANDAT,
      caseId: "F-ETV",
      sicherheit: "sicher",
      flags: i === 0 ? { durchgefuehrt: true } : {},
    }));
  const input = (n: number) =>
    leitfall({
      fall: { id: "F-ETV", mandateId: MANDAT, kategorie: "etv", mandatLabel: "Parkterrassen 8 (Objekt-ID 1052)" },
      rules: [etv],
      activities: acts(n),
      timeEntries: [],
    });

  it("eine Position je Vorgang, egal wie viele Belege", () => {
    const r = fund(evaluateCase(input(2)));
    expect(r.positions.map((p) => [p.ruleKey, p.betragCent])).toEqual([["4.2", 28500]]);
    expect(r.freigabeMoeglich).toBe(true);
  });

  it("ohne zugeordnete Aktivität kein Fund", () => {
    expect(evaluateCase(input(0)).kind).toBe("nichts");
  });
});

describe("Zeitregel ohne Pauschalen (Donauufer, Inselblick)", () => {
  const nurZeit = () => leitfall({ rules: [r53], activities: aktivitaeten().filter((a) => a.quelle === "email") });

  it("ohne Zeiteintrag: wartet, Betrag offen", () => {
    const r = fund(evaluateCase({ ...nurZeit(), timeEntries: [] }));
    expect(r.status).toBe("wartet");
    expect(r.positions).toEqual([]);
    expect(r.summeCent).toBe(0);
    expect(r.zeitOffen).toBe(true);
  });

  it("Schwelle nicht erreicht und keine Pauschalen → kein Fund", () => {
    const r = evaluateCase({ ...nurZeit(), timeEntries: [{ person: "M. Huber", minuten: 60, kategorie: "schaden", erfasstAm: "2026-11-05" }] });
    expect(r).toEqual({ kind: "nichts", grund: "Schwelle nicht erreicht" });
  });

  it("mehrere Personen werden addiert", () => {
    const r = fund(
      evaluateCase({
        ...nurZeit(),
        timeEntries: [
          { person: "M. Huber", minuten: 150, kategorie: "schaden", erfasstAm: "2026-11-05" },
          { person: "S. Kraus", minuten: 78, kategorie: "schaden", erfasstAm: "2026-11-06" },
        ],
      }),
    );
    expect(r.positions[0].minuten).toBe(228);
    expect(r.summeCent).toBe(29640);
  });

  it("Zeit nach Export gesperrt: Zeitposition schon exportiert → wartet nicht mehr (F11)", () => {
    const r = evaluateCase({
      ...nurZeit(),
      timeEntries: [],
      frozen: [{ findingId: "CH-1", ruleKey: "5.3", typ: "zeit", kategorie: "schaden", activityId: null, exportId: 3 }],
    });
    expect(r.kind).toBe("nichts");
  });

  it("Vertragsversion: Regel aus einem abgelaufenen Vertrag gilt nicht", () => {
    const alt = { ...vertragV2, id: "c-alt", version: 1, gueltigVon: "2022-01-01", gueltigBis: "2024-12-31" };
    const rules = [{ ...r53, contractId: "c-alt" }, { ...r55, contractId: "c-alt" }];
    // Nur Mails: nichts, was ohne Vertrag abrechenbar wäre → kein Fund.
    expect(evaluateCase({ ...nurZeit(), contracts: [alt], rules }).kind).toBe("nichts");
    // Mit Ortstermin und Beirat: Fund ohne Positionen, Prüfschritt 2 rot (PLAN F7).
    const r = fund(evaluateCase(leitfall({ contracts: [alt], rules })));
    expect(r.positions).toEqual([]);
    expect(r.pruefschritte.find((s) => s.key === "vertrag")!.ok).toBe(false);
    expect(r.pruefschritte.find((s) => s.key === "abgerechnet")!.ok).toBe(true);
    expect(r.freigabeMoeglich).toBe(false);
  });
});

describe("Randfälle", () => {
  it("Zeitregel ohne Schwelle: jede eingetragene Minute zählt", () => {
    const rules = [{ ...r53, triggerMin: null }];
    const r = fund(evaluateCase(leitfall({ rules, timeEntries: [{ person: "M. Huber", minuten: 30, kategorie: "schaden", erfasstAm: "2026-11-05" }] })));
    expect(r.positions[0]).toMatchObject({ minuten: 30, betragCent: 3900, grundlage: "§ 5.3 · > 0 Min. erfüllt" });
  });

  it("Vorgang über den Jahreswechsel: Zeitraum mit beiden Jahreszahlen", () => {
    const acts = aktivitaeten().slice(0, 13);
    acts[0] = { ...acts[0], datum: "2025-12-30", zeitpunkt: "2025-12-30T09:00:00+01:00" };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.pruefschritte[1].detail).toBe("gültig am 30.12.2025–05.11.2026 (Version 2)");
  });

  it("Beiratsprotokoll ohne bestätigte Beiratsregel → keine Position, aber kein Fehler", () => {
    const r = fund(evaluateCase(leitfall({ rules: [r53, r54] })));
    expect(r.positions.map((p) => p.ruleKey)).toEqual(["5.3", "5.4"]);
  });

  it("nur Mails und keine passende Regel → kein Fund mit Begründung", () => {
    const acts = aktivitaeten().filter((a) => a.quelle === "email");
    expect(evaluateCase(leitfall({ rules: [r54, r55], activities: acts, timeEntries: [] }))).toEqual({
      kind: "nichts",
      grund: "keine passende bestätigte Regel",
    });
  });

  it("freigegeben, aber noch nicht exportiert: Verweis auf den Fund", () => {
    const etvRule: EngineRule = { ...r54, id: "r-4.2", ruleKey: "4.2", bezeichnung: "ETV", betragCent: 28500, kategorie: "etv" };
    const acts = aktivitaeten().slice(0, 2).map((a): EngineActivity => ({ ...a, caseId: "F-ETV" }));
    const r = fund(
      evaluateCase(
        leitfall({
          fall: { id: "F-ETV", mandateId: MANDAT, kategorie: "etv", mandatLabel: "Parkterrassen 8" },
          rules: [etvRule],
          activities: acts,
          timeEntries: [],
          frozen: [{ findingId: "CH-1002", ruleKey: "4.2", typ: "pauschale", kategorie: "etv", activityId: "a-1", exportId: null }],
        }),
      ),
    );
    expect(r.verwurfsgrund).toBe("bereits berechnet (Fund CH-1002)");
  });

  it("Termin vorhanden, aber nicht durchgeführt, im Prüfschritt sichtbar", () => {
    const acts = aktivitaeten().slice(0, 13);
    acts[6] = { ...acts[6], flags: {} };
    const r = fund(evaluateCase(leitfall({ activities: acts })));
    expect(r.pruefschritte[2].detail).toBe("13 Quellen, Termin nicht durchgeführt");
  });
});
