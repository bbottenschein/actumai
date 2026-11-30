/**
 * Datenbankschema von ActumAI (siehe PLAN.md › Datenbank).
 *
 * - Geld immer in Cent als Integer, nie als Kommazahl.
 * - Alle Tabellen haben Row Level Security an und keine Policies: Die öffentliche
 *   Supabase-Data-API liefert dadurch nichts. Die App greift nur serverseitig per
 *   Postgres-Verbindung zu (DATABASE_URL), an RLS vorbei.
 * - Aufzählungen sind Text mit TypeScript-Typ statt Postgres-Enum, damit spätere
 *   Erweiterungen keine heiklen Enum-Migrationen brauchen.
 */
import {
  boolean,
  date,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------------------------------------------------------------------------
// Verwaltung
// ---------------------------------------------------------------------------

/** Genau eine Zeile (id = 1): Einstellungen der Verwaltung und Zähler. */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  verwaltungName: text("verwaltung_name").notNull().default(""),
  /** Nur mit Beispieldaten gesetzt (29.11.2026), sonst gilt das echte Datum. */
  stichtag: date("stichtag"),
  naechsteFundNr: integer("naechste_fund_nr").notNull().default(1001),
  kiAufrufeHeute: integer("ki_aufrufe_heute").notNull().default(0),
  kiDatum: date("ki_datum"),
  beispieldaten: boolean("beispieldaten").notNull().default(false),
}).enableRLS();

export const staff = pgTable("staff", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  rolle: text("rolle").notNull().default(""),
  createdAt: createdAt(),
}).enableRLS();

// ---------------------------------------------------------------------------
// Mandate, Verträge, Regeln
// ---------------------------------------------------------------------------

export const mandate = pgTable("mandate", {
  id: uuid("id").primaryKey().defaultRandom(),
  wegName: text("weg_name").notNull(),
  objektId: text("objekt_id").notNull().unique(),
  adresse: text("adresse").notNull().default(""),
  aliase: jsonb("aliase").$type<string[]>().notNull().default([]),
  einheiten: integer("einheiten").notNull().default(0),
  grundhonorarCent: integer("grundhonorar_cent").notNull().default(0),
  verantwortlich: uuid("verantwortlich").references(() => staff.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}).enableRLS();

export type ContractStatus = "hochgeladen" | "geprueft";

export const contracts = pgTable("contracts", {
  id: uuid("id").primaryKey().defaultRandom(),
  mandateId: uuid("mandate_id").notNull().references(() => mandate.id, { onDelete: "cascade" }),
  version: integer("version").notNull().default(1),
  gueltigVon: date("gueltig_von").notNull(),
  gueltigBis: date("gueltig_bis"),
  dateiname: text("dateiname").notNull().default(""),
  volltext: text("volltext").notNull().default(""),
  /** Text je Seite (Index 0 = Seite 1), für Seitenangaben und Hervorhebungen. */
  seiten: jsonb("seiten").$type<string[]>().notNull().default([]),
  status: text("status").$type<ContractStatus>().notNull().default("hochgeladen"),
  createdAt: createdAt(),
}).enableRLS();

export type RuleTyp = "zeit" | "pauschale";
export type RuleBasis = "gesamt" | "ueberschreitung";
export type RuleKategorie = "schaden" | "ortstermin" | "beirat" | "etv" | "mahnwesen";
export type RuleStatus = "vorgeschlagen" | "bestaetigt" | "gesperrt";

export const rules = pgTable("rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  contractId: uuid("contract_id").notNull().references(() => contracts.id, { onDelete: "cascade" }),
  ruleKey: text("rule_key").notNull(),
  bezeichnung: text("bezeichnung").notNull(),
  typ: text("typ").$type<RuleTyp>(),
  triggerMin: integer("trigger_min"),
  basis: text("basis").$type<RuleBasis>(),
  satzCent: integer("satz_cent"),
  betragCent: integer("betrag_cent"),
  bedingungText: text("bedingung_text").notNull().default(""),
  kategorie: text("kategorie").$type<RuleKategorie>(),
  quelleKlauselText: text("quelle_klausel_text").notNull().default(""),
  quelleSeite: integer("quelle_seite"),
  status: text("status").$type<RuleStatus>().notNull().default("vorgeschlagen"),
  sperrgrund: text("sperrgrund"),
  herkunft: text("herkunft").$type<"ki" | "hand">().notNull().default("hand"),
  version: integer("version").notNull().default(1),
  bestaetigtVon: text("bestaetigt_von"),
  bestaetigtAm: timestamp("bestaetigt_am", { withTimezone: true }),
  createdAt: createdAt(),
}).enableRLS();

// ---------------------------------------------------------------------------
// Vorgänge und Aktivitäten
// ---------------------------------------------------------------------------

export const cases = pgTable("cases", {
  /** Lesbare Nummer, z. B. F-2611-048. */
  id: text("id").primaryKey(),
  mandateId: uuid("mandate_id").notNull().references(() => mandate.id, { onDelete: "cascade" }),
  titel: text("titel").notNull(),
  kategorie: text("kategorie").$type<RuleKategorie>().notNull(),
  eroeffnetAm: date("eroeffnet_am").notNull(),
  verantwortlich: text("verantwortlich").notNull().default(""),
  zusammenfassung: text("zusammenfassung"),
  schluesselwoerter: jsonb("schluesselwoerter").$type<string[]>().notNull().default([]),
  schadennummern: jsonb("schadennummern").$type<string[]>().notNull().default([]),
  herkunft: text("herkunft").$type<"hand" | "ki_vorschlag" | "beispiel">().notNull().default("hand"),
  createdAt: createdAt(),
}).enableRLS();

export type ActivityQuelle = "email" | "telefon" | "kalender" | "protokoll";
export type ZuordnungSicherheit = "offen" | "sicher" | "pruefen" | "anderer_vorgang";
export type ActivityFlags = {
  durchgefuehrt?: boolean;
  regelbetreuung?: boolean;
  beirat_ausserordentlich?: boolean;
};
export type NeuerVorgangVorschlag = { titel: string; kategorie: RuleKategorie; grund: string };

export const activities = pgTable("activities", {
  id: uuid("id").primaryKey().defaultRandom(),
  quelle: text("quelle").$type<ActivityQuelle>().notNull(),
  zeitpunkt: timestamp("zeitpunkt", { withTimezone: true }).notNull(),
  absender: text("absender").notNull().default(""),
  empfaenger: text("empfaenger").notNull().default(""),
  betreff: text("betreff").notNull().default(""),
  text: text("text").notNull().default(""),
  mandateId: uuid("mandate_id").references(() => mandate.id, { onDelete: "set null" }),
  caseId: text("case_id").references(() => cases.id, { onDelete: "set null" }),
  zuordnungGrund: text("zuordnung_grund"),
  zuordnungSicherheit: text("zuordnung_sicherheit").$type<ZuordnungSicherheit>().notNull().default("offen"),
  zuordnungVon: text("zuordnung_von").$type<"ki" | "mensch">(),
  vorschlagNeuerVorgang: jsonb("vorschlag_neuer_vorgang").$type<NeuerVorgangVorschlag>(),
  flags: jsonb("flags").$type<ActivityFlags>().notNull().default({}),
  importArt: text("import").$type<"formular" | "eml" | "beispiel">().notNull().default("formular"),
  createdAt: createdAt(),
}).enableRLS();

export const timeEntries = pgTable(
  "time_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
    person: text("person").notNull(),
    minuten: integer("minuten").notNull(),
    kategorie: text("kategorie").$type<RuleKategorie>().notNull(),
    notiz: text("notiz").notNull().default(""),
    erfasstAm: date("erfasst_am").notNull(),
    createdAt: createdAt(),
  },
  // Ein Eintrag je Person und Vorgang; Speichern ersetzt ihn (PLAN F6).
  (t) => [uniqueIndex("time_entries_case_person").on(t.caseId, t.person)],
).enableRLS();

// ---------------------------------------------------------------------------
// Leistungsnachweise, Rechnungen, Exporte
// ---------------------------------------------------------------------------

export type FindingStatus =
  | "neu"
  | "in_pruefung"
  | "freigegeben"
  | "exportiert"
  | "rechnung_gestellt"
  | "bezahlt"
  | "verworfen"
  | "wartet";

export type Pruefschritt = { key: string; titel: string; ok: boolean; detail: string };

export const exports = pgTable("exports", {
  id: serial("id").primaryKey(),
  erstelltAm: timestamp("erstellt_am", { withTimezone: true }).notNull().defaultNow(),
  dateiCsv: text("datei_csv").notNull(),
}).enableRLS();

export const findings = pgTable("findings", {
  /** Lesbare Nummer, z. B. CH-4187. */
  id: text("id").primaryKey(),
  caseId: text("case_id").notNull().references(() => cases.id, { onDelete: "cascade" }),
  status: text("status").$type<FindingStatus>().notNull().default("neu"),
  wartegrund: text("wartegrund"),
  summeCent: integer("summe_cent").notNull().default(0),
  pruefschritte: jsonb("pruefschritte").$type<Pruefschritt[]>().notNull().default([]),
  freigegebenVon: text("freigegeben_von"),
  freigegebenAm: timestamp("freigegeben_am", { withTimezone: true }),
  regelVersionen: jsonb("regel_versionen").$type<Record<string, unknown>[]>(),
  verwurfsgrund: text("verwurfsgrund"),
  /** Von Hand verworfen (Person) – sonst automatisch „bereits berechnet“. */
  verworfenVon: text("verworfen_von"),
  geoeffnetAm: timestamp("geoeffnet_am", { withTimezone: true }),
  rechnungGestelltAm: timestamp("rechnung_gestellt_am", { withTimezone: true }),
  bezahltAm: timestamp("bezahlt_am", { withTimezone: true }),
  createdAt: createdAt(),
}).enableRLS();

export const findingPositions = pgTable("finding_positions", {
  id: uuid("id").primaryKey().defaultRandom(),
  findingId: text("finding_id").notNull().references(() => findings.id, { onDelete: "cascade" }),
  /** Eindeutige Referenz für Export und Doppelversand-Schutz, z. B. CH-4187-1. */
  referenz: text("referenz").notNull().unique(),
  ruleId: uuid("rule_id").references(() => rules.id, { onDelete: "set null" }),
  bezeichnung: text("bezeichnung").notNull(),
  grundlage: text("grundlage").notNull().default(""),
  /** Menge in Tausendsteln (3,8 h = 3800), damit auch hier keine Kommazahlen nötig sind. */
  mengeMilli: integer("menge_milli").notNull(),
  einheit: text("einheit").notNull(),
  satzCent: integer("satz_cent").notNull(),
  betragCent: integer("betrag_cent").notNull(),
  minuten: integer("minuten"),
  activityId: uuid("activity_id").references(() => activities.id, { onDelete: "set null" }),
  exportId: integer("export_id").references(() => exports.id, { onDelete: "set null" }),
}).enableRLS();

export const invoiceLines = pgTable("invoice_lines", {
  id: uuid("id").primaryKey().defaultRandom(),
  mandateId: uuid("mandate_id").notNull().references(() => mandate.id, { onDelete: "cascade" }),
  rechnungsnr: text("rechnungsnr").notNull(),
  datum: date("datum").notNull(),
  caseRef: text("case_ref").notNull(),
  ruleKey: text("rule_key").notNull(),
  betragCent: integer("betrag_cent").notNull(),
  status: text("status").notNull().default(""),
  quelle: text("quelle").$type<"csv" | "formular" | "beispiel">().notNull().default("formular"),
  createdAt: createdAt(),
}).enableRLS();

/** Reihenfolge zum Leeren aller Datentabellen (Kinder vor Eltern), ohne `settings`. */
export const DATA_TABLES = [
  "finding_positions",
  "findings",
  "exports",
  "time_entries",
  "activities",
  "invoice_lines",
  "rules",
  "contracts",
  "cases",
  "mandate",
  "staff",
] as const;
