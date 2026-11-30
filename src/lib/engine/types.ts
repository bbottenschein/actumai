/**
 * Eingaben und Ergebnis der Rechenlogik. Bewusst unabhängig vom Datenbankschema:
 * Die Engine ist rein (keine DB, keine KI, kein „heute“) und vollständig getestet.
 * Datumswerte sind Kalendertage als YYYY-MM-DD (Europe/Berlin, vom Aufrufer berechnet).
 */
import type {
  ActivityFlags,
  ActivityQuelle,
  RuleBasis,
  RuleKategorie,
  RuleStatus,
  RuleTyp,
  ZuordnungSicherheit,
} from "@/lib/db/schema";

export type EngineContract = {
  id: string;
  version: number;
  gueltigVon: string;
  /** null = unbefristet */
  gueltigBis: string | null;
};

export type EngineRule = {
  id: string;
  contractId: string;
  ruleKey: string;
  bezeichnung: string;
  typ: RuleTyp | null;
  triggerMin: number | null;
  basis: RuleBasis | null;
  satzCent: number | null;
  betragCent: number | null;
  kategorie: RuleKategorie | null;
  status: RuleStatus;
  version: number;
};

export type EngineCase = {
  id: string;
  mandateId: string;
  kategorie: RuleKategorie;
  /** z. B. „Sonnenhof 12 (Objekt-ID 1048)“ – nur für die Prüfschritte. */
  mandatLabel: string;
};

export type EngineActivity = {
  id: string;
  quelle: ActivityQuelle;
  /** Kalendertag der Aktivität in Berlin. */
  datum: string;
  /** Zeitpunkt (ISO) – nur für die Reihenfolge. */
  zeitpunkt: string;
  mandateId: string | null;
  caseId: string | null;
  sicherheit: ZuordnungSicherheit;
  flags: ActivityFlags;
};

export type EngineTimeEntry = {
  person: string;
  minuten: number;
  kategorie: RuleKategorie;
  erfasstAm: string;
};

export type EngineInvoiceLine = {
  rechnungsnr: string;
  datum: string;
  caseRef: string;
  ruleKey: string;
};

/** Position aus einem bereits freigegebenen oder exportierten Fund desselben Vorgangs. */
export type FrozenPosition = {
  findingId: string;
  ruleKey: string;
  typ: RuleTyp;
  kategorie: RuleKategorie | null;
  activityId: string | null;
  exportId: number | null;
};

export type EngineInput = {
  fall: EngineCase;
  contracts: EngineContract[];
  rules: EngineRule[];
  /** Alle Aktivitäten des Mandats; die Engine wählt die des Vorgangs selbst aus. */
  activities: EngineActivity[];
  timeEntries: EngineTimeEntry[];
  invoiceLines: EngineInvoiceLine[];
  frozen: FrozenPosition[];
  /** Stand des letzten ERP-Imports (für Prüfschritt 5), oder null. */
  erpStand: string | null;
};

export type ProposedPosition = {
  ruleId: string;
  ruleKey: string;
  typ: RuleTyp;
  kategorie: RuleKategorie | null;
  bezeichnung: string;
  grundlage: string;
  /** Menge in Tausendsteln (3,8 h = 3800, 1 Termin = 1000). */
  mengeMilli: number;
  einheit: "h" | "Stk.";
  satzCent: number;
  betragCent: number;
  minuten: number | null;
  activityId: string | null;
};

export type Pruefschritt = { key: string; titel: string; ok: boolean; detail: string };

export type EngineResult =
  /** Für diesen Vorgang gibt es (noch) nichts vorzuschlagen. */
  | { kind: "nichts"; grund: string }
  | {
      kind: "fund";
      status: "neu" | "wartet" | "verworfen";
      wartegrund: "zeit_fehlt" | null;
      verwurfsgrund: string | null;
      positions: ProposedPosition[];
      summeCent: number;
      /** Erwartete, aber noch nicht bezifferbare Zeitposition (Anzeige „+ Zeit offen“). */
      zeitOffen: boolean;
      pruefschritte: Pruefschritt[];
      freigabeMoeglich: boolean;
    };
