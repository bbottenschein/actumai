CREATE TABLE "activities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quelle" text NOT NULL,
	"zeitpunkt" timestamp with time zone NOT NULL,
	"absender" text DEFAULT '' NOT NULL,
	"empfaenger" text DEFAULT '' NOT NULL,
	"betreff" text DEFAULT '' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"mandate_id" uuid,
	"case_id" text,
	"zuordnung_grund" text,
	"zuordnung_sicherheit" text DEFAULT 'offen' NOT NULL,
	"zuordnung_von" text,
	"vorschlag_neuer_vorgang" jsonb,
	"flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"import" text DEFAULT 'formular' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cases" (
	"id" text PRIMARY KEY NOT NULL,
	"mandate_id" uuid NOT NULL,
	"titel" text NOT NULL,
	"kategorie" text NOT NULL,
	"eroeffnet_am" date NOT NULL,
	"verantwortlich" text DEFAULT '' NOT NULL,
	"zusammenfassung" text,
	"schluesselwoerter" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"schadennummern" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"herkunft" text DEFAULT 'hand' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cases" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mandate_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"gueltig_von" date NOT NULL,
	"gueltig_bis" date,
	"dateiname" text DEFAULT '' NOT NULL,
	"volltext" text DEFAULT '' NOT NULL,
	"seiten" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'hochgeladen' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "contracts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "exports" (
	"id" serial PRIMARY KEY NOT NULL,
	"erstellt_am" timestamp with time zone DEFAULT now() NOT NULL,
	"datei_csv" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "finding_positions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"finding_id" text NOT NULL,
	"referenz" text NOT NULL,
	"rule_id" uuid,
	"bezeichnung" text NOT NULL,
	"grundlage" text DEFAULT '' NOT NULL,
	"menge_milli" integer NOT NULL,
	"einheit" text NOT NULL,
	"satz_cent" integer NOT NULL,
	"betrag_cent" integer NOT NULL,
	"minuten" integer,
	"activity_id" uuid,
	"export_id" integer,
	CONSTRAINT "finding_positions_referenz_unique" UNIQUE("referenz")
);
--> statement-breakpoint
ALTER TABLE "finding_positions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "findings" (
	"id" text PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"status" text DEFAULT 'neu' NOT NULL,
	"wartegrund" text,
	"summe_cent" integer DEFAULT 0 NOT NULL,
	"pruefschritte" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"freigegeben_von" text,
	"freigegeben_am" timestamp with time zone,
	"regel_versionen" jsonb,
	"verwurfsgrund" text,
	"geoeffnet_am" timestamp with time zone,
	"rechnung_gestellt_am" timestamp with time zone,
	"bezahlt_am" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "findings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mandate_id" uuid NOT NULL,
	"rechnungsnr" text NOT NULL,
	"datum" date NOT NULL,
	"case_ref" text NOT NULL,
	"rule_key" text NOT NULL,
	"betrag_cent" integer NOT NULL,
	"status" text DEFAULT '' NOT NULL,
	"quelle" text DEFAULT 'formular' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "invoice_lines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "mandate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"weg_name" text NOT NULL,
	"objekt_id" text NOT NULL,
	"adresse" text DEFAULT '' NOT NULL,
	"aliase" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"einheiten" integer DEFAULT 0 NOT NULL,
	"grundhonorar_cent" integer DEFAULT 0 NOT NULL,
	"verantwortlich" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mandate_objekt_id_unique" UNIQUE("objekt_id")
);
--> statement-breakpoint
ALTER TABLE "mandate" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"contract_id" uuid NOT NULL,
	"rule_key" text NOT NULL,
	"bezeichnung" text NOT NULL,
	"typ" text,
	"trigger_min" integer,
	"basis" text,
	"satz_cent" integer,
	"betrag_cent" integer,
	"bedingung_text" text DEFAULT '' NOT NULL,
	"kategorie" text,
	"quelle_klausel_text" text DEFAULT '' NOT NULL,
	"quelle_seite" integer,
	"status" text DEFAULT 'vorgeschlagen' NOT NULL,
	"sperrgrund" text,
	"herkunft" text DEFAULT 'hand' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"bestaetigt_von" text,
	"bestaetigt_am" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rules" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"verwaltung_name" text DEFAULT '' NOT NULL,
	"stichtag" date,
	"naechste_fund_nr" integer DEFAULT 1001 NOT NULL,
	"ki_aufrufe_heute" integer DEFAULT 0 NOT NULL,
	"ki_datum" date,
	"beispieldaten" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"rolle" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "staff" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "time_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" text NOT NULL,
	"person" text NOT NULL,
	"minuten" integer NOT NULL,
	"kategorie" text NOT NULL,
	"notiz" text DEFAULT '' NOT NULL,
	"erfasst_am" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "time_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_mandate_id_mandate_id_fk" FOREIGN KEY ("mandate_id") REFERENCES "public"."mandate"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cases" ADD CONSTRAINT "cases_mandate_id_mandate_id_fk" FOREIGN KEY ("mandate_id") REFERENCES "public"."mandate"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contracts" ADD CONSTRAINT "contracts_mandate_id_mandate_id_fk" FOREIGN KEY ("mandate_id") REFERENCES "public"."mandate"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finding_positions" ADD CONSTRAINT "finding_positions_finding_id_findings_id_fk" FOREIGN KEY ("finding_id") REFERENCES "public"."findings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finding_positions" ADD CONSTRAINT "finding_positions_rule_id_rules_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."rules"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finding_positions" ADD CONSTRAINT "finding_positions_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finding_positions" ADD CONSTRAINT "finding_positions_export_id_exports_id_fk" FOREIGN KEY ("export_id") REFERENCES "public"."exports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "findings" ADD CONSTRAINT "findings_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_mandate_id_mandate_id_fk" FOREIGN KEY ("mandate_id") REFERENCES "public"."mandate"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mandate" ADD CONSTRAINT "mandate_verantwortlich_staff_id_fk" FOREIGN KEY ("verantwortlich") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rules" ADD CONSTRAINT "rules_contract_id_contracts_id_fk" FOREIGN KEY ("contract_id") REFERENCES "public"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "time_entries" ADD CONSTRAINT "time_entries_case_id_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "time_entries_case_person" ON "time_entries" USING btree ("case_id","person");