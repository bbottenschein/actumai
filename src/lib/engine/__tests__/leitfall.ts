/**
 * Testdaten: Leitfall WEG Sonnenhof 12, Vorgang F-2611-048 (Briefing 8.2/8.3).
 * Jeder Test baut sich daraus seine Variante.
 */
import type {
  EngineActivity,
  EngineContract,
  EngineInput,
  EngineRule,
  EngineTimeEntry,
} from "../types";

export const MANDAT = "m-1048";
export const FALL = "F-2611-048";

export const vertragV2: EngineContract = {
  id: "c-1048-v2",
  version: 2,
  gueltigVon: "2025-01-01",
  gueltigBis: "2027-12-31",
};

const base = { contractId: vertragV2.id, version: 1 };

export const r53: EngineRule = {
  ...base,
  id: "r-5.3",
  ruleKey: "5.3",
  bezeichnung: "Schadenskoordination",
  typ: "zeit",
  triggerMin: 60,
  basis: "gesamt",
  satzCent: 7800,
  betragCent: null,
  kategorie: "schaden",
  status: "bestaetigt",
};
export const r54: EngineRule = {
  ...base,
  id: "r-5.4",
  ruleKey: "5.4",
  bezeichnung: "Ortstermin",
  typ: "pauschale",
  triggerMin: null,
  basis: null,
  satzCent: null,
  betragCent: 8500,
  kategorie: "ortstermin",
  status: "bestaetigt",
};
export const r55: EngineRule = {
  ...base,
  id: "r-5.5",
  ruleKey: "5.5",
  bezeichnung: "Beiratsabstimmung",
  typ: "pauschale",
  triggerMin: null,
  basis: null,
  satzCent: null,
  betragCent: 4900,
  kategorie: "beirat",
  status: "bestaetigt",
};
export const r56: EngineRule = {
  ...base,
  id: "r-5.6",
  ruleKey: "5.6",
  bezeichnung: "Sonstige Mehrarbeit",
  typ: null,
  triggerMin: null,
  basis: null,
  satzCent: null,
  betragCent: null,
  kategorie: null,
  status: "gesperrt",
};

let n = 0;
function act(
  datum: string,
  zeit: string,
  quelle: EngineActivity["quelle"],
  extra: Partial<EngineActivity> = {},
): EngineActivity {
  n += 1;
  return {
    id: `a-${n}`,
    quelle,
    datum,
    zeitpunkt: `${datum}T${zeit}:00+01:00`,
    mandateId: MANDAT,
    caseId: FALL,
    sicherheit: "sicher",
    flags: {},
    ...extra,
  };
}

/** Die 14 Aktivitäten aus Briefing 8.3 (Nr. 8 „bitte prüfen“ ist hier schon bestätigt). */
export function aktivitaeten(): EngineActivity[] {
  n = 0;
  return [
    act("2026-11-03", "08:42", "email"),
    act("2026-11-03", "09:15", "telefon"),
    act("2026-11-03", "10:20", "email"),
    act("2026-11-03", "13:05", "email"),
    act("2026-11-03", "16:40", "email"),
    act("2026-11-04", "08:10", "email"),
    act("2026-11-04", "11:00", "kalender", { flags: { durchgefuehrt: true } }),
    act("2026-11-04", "14:30", "protokoll", { flags: { beirat_ausserordentlich: true } }),
    act("2026-11-04", "16:20", "email"),
    act("2026-11-05", "08:55", "email"),
    act("2026-11-05", "10:00", "telefon"),
    act("2026-11-05", "11:30", "email"),
    act("2026-11-05", "15:00", "email"),
    // Nr. 14: Rückfrage zur Hausgeldabrechnung – anderer Vorgang
    act("2026-11-06", "09:05", "email", { caseId: null, sicherheit: "anderer_vorgang" }),
  ];
}

export const zeitHuber: EngineTimeEntry = {
  person: "M. Huber",
  minuten: 228,
  kategorie: "schaden",
  erfasstAm: "2026-11-05",
};

export function leitfall(overrides: Partial<EngineInput> = {}): EngineInput {
  return {
    fall: { id: FALL, mandateId: MANDAT, kategorie: "schaden", mandatLabel: "Sonnenhof 12 (Objekt-ID 1048)" },
    contracts: [vertragV2],
    rules: [r53, r54, r55, r56],
    activities: aktivitaeten(),
    timeEntries: [zeitHuber],
    invoiceLines: [],
    frozen: [],
    erpStand: "2026-11-28",
    ...overrides,
  };
}
