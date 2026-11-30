import "server-only";
import { eq, sql } from "drizzle-orm";
import data from "../../../fixtures/beispieldaten.json";
import leitfall from "../../../fixtures/activities/sonnenhof12.json";
import sonnenhofSeiten from "../../../fixtures/contracts/sonnenhof12_v2.pages.json";
import { berlinLocalToDate } from "@/lib/date";
import { db } from "@/lib/db/client";
import {
  activities,
  type ActivityFlags,
  type ActivityQuelle,
  cases,
  contracts,
  findingPositions,
  findings,
  invoiceLines,
  mandate,
  type RuleKategorie,
  rules,
  settings,
  staff,
} from "@/lib/db/schema";
import { recomputeCase } from "@/lib/findings/recompute";
import { resetEverything } from "./reset";

const at = (local: string) => {
  const d = berlinLocalToDate(local);
  if (!d) throw new Error(`Ungültige Zeit in den Beispieldaten: ${local}`);
  return d;
};

/**
 * Lädt das Szenario aus dem Briefing (Abschnitt 8): DonauHaus Verwaltung GmbH, 7 Mandate,
 * Leitfall Sonnenhof 12 (Vertrag ohne Regeln, 14 Aktivitäten im Posteingang) und sechs
 * weitere Fälle in ihren Startzuständen. Ersetzt alle vorhandenen Daten.
 */
export async function loadBeispieldaten(): Promise<void> {
  await resetEverything();
  await db
    .update(settings)
    .set({ verwaltungName: data.verwaltung, stichtag: data.stichtag, beispieldaten: true })
    .where(eq(settings.id, 1));

  const people = await db.insert(staff).values(data.mitarbeitende).returning();
  const huber = people.find((p) => p.name === "M. Huber")!;
  const regelBestaetigtAm = at("2026-11-02T09:00");

  const mandatId = new Map<string, string>();
  for (const m of data.mandate) {
    const [row] = await db
      .insert(mandate)
      .values({
        objektId: m.objektId,
        wegName: m.wegName,
        adresse: m.adresse,
        aliase: m.aliase,
        einheiten: m.einheiten,
        grundhonorarCent: m.grundhonorar,
        verantwortlich: huber.id,
      })
      .returning({ id: mandate.id });
    mandatId.set(m.objektId, row.id);

    const v = m.vertrag;
    const seiten = "seitenAus" in v ? (sonnenhofSeiten as string[]) : [v.text as string];
    const [c] = await db
      .insert(contracts)
      .values({
        mandateId: row.id,
        version: v.version,
        gueltigVon: v.gueltigVon,
        gueltigBis: v.gueltigBis,
        dateiname: v.dateiname,
        seiten,
        volltext: seiten.join("\n\n"),
        status: v.regeln.length ? "geprueft" : "hochgeladen",
      })
      .returning({ id: contracts.id });
    for (const r of v.regeln as Record<string, unknown>[]) {
      await db.insert(rules).values({
        contractId: c.id,
        ruleKey: r.ruleKey as string,
        bezeichnung: r.bezeichnung as string,
        typ: r.typ as "zeit" | "pauschale",
        triggerMin: (r.triggerMin as number) ?? null,
        basis: (r.basis as "gesamt" | "ueberschreitung") ?? null,
        satzCent: (r.satzCent as number) ?? null,
        betragCent: (r.betragCent as number) ?? null,
        kategorie: r.kategorie as RuleKategorie,
        bedingungText: r.bedingungText as string,
        quelleKlauselText: r.quelleKlauselText as string,
        quelleSeite: 1,
        status: "bestaetigt",
        herkunft: "hand",
        bestaetigtVon: huber.name,
        bestaetigtAm: regelBestaetigtAm,
      });
    }
  }

  // Leitfall: Vorgang aus dem Ticket-Export, die 14 Aktivitäten liegen noch im Posteingang.
  const lv = leitfall.vorgang;
  await db.insert(cases).values({
    id: lv.id,
    mandateId: mandatId.get(leitfall.mandat)!,
    titel: lv.titel,
    kategorie: lv.kategorie as RuleKategorie,
    eroeffnetAm: lv.eroeffnet_am,
    verantwortlich: lv.verantwortlich,
    schluesselwoerter: lv.schluesselwoerter,
    schadennummern: lv.schadennummern,
    herkunft: "beispiel",
  });
  await db.insert(activities).values(
    leitfall.aktivitaeten.map((a) => ({
      quelle: a.quelle as ActivityQuelle,
      zeitpunkt: at(a.zeitpunkt),
      absender: a.absender,
      empfaenger: a.empfaenger,
      betreff: a.betreff,
      text: a.text,
      flags: a.flags as ActivityFlags,
      importArt: "beispiel" as const,
    })),
  );

  // ERP-Export bestehender Rechnungen (Stand 28.11.2026).
  const erpStand = at(data.erpStand);
  await db.insert(invoiceLines).values(
    data.rechnungen.map((r) => ({ ...r, mandateId: mandatId.get(r.objektId)!, quelle: "beispiel" as const, createdAt: erpStand })),
  );

  // Weitere Fälle, bereits zugeordnet; jeder bekommt die Fund-Nummer aus den Entwürfen.
  for (const f of data.faelle) {
    const mId = mandatId.get(f.objektId)!;
    const weg = data.mandate.find((m) => m.objektId === f.objektId)!.wegName;
    await db.insert(cases).values({
      id: f.id,
      mandateId: mId,
      titel: f.titel,
      kategorie: f.kategorie as RuleKategorie,
      eroeffnetAm: f.eroeffnetAm,
      verantwortlich: huber.name,
      schluesselwoerter: f.schluesselwoerter,
      schadennummern: "schadennummern" in f ? (f.schadennummern as string[]) : [],
      herkunft: "beispiel",
    });
    await db.insert(activities).values(
      (f.aktivitaeten as Record<string, unknown>[]).map((a) => ({
        quelle: a.quelle as ActivityQuelle,
        zeitpunkt: at(a.zeitpunkt as string),
        absender: (a.absender as string) ?? "",
        empfaenger: (a.empfaenger as string) ?? "",
        betreff: a.betreff as string,
        text: a.text as string,
        flags: ((a.flags as ActivityFlags) ?? {}) as ActivityFlags,
        mandateId: mId,
        caseId: f.id,
        zuordnungSicherheit: "sicher" as const,
        zuordnungVon: "ki" as const,
        zuordnungGrund: `Adresse „${weg}“`,
        importArt: "beispiel" as const,
      })),
    );
    await db.update(settings).set({ naechsteFundNr: f.fundNr }).where(eq(settings.id, 1));
    await recomputeCase(f.id);

    const fundId = `CH-${f.fundNr}`;
    if ("status" in f && f.status === "in_pruefung") {
      await db.update(findings).set({ status: "in_pruefung", geoeffnetAm: at("2026-11-25T14:00") }).where(eq(findings.id, fundId));
    }
    if ("status" in f && f.status === "freigegeben") {
      const pos = await db.select().from(findingPositions).where(eq(findingPositions.findingId, fundId));
      await db
        .update(findings)
        .set({
          status: "freigegeben",
          freigegebenVon: (f as { freigegebenVon: string }).freigegebenVon,
          freigegebenAm: at((f as { freigegebenAm: string }).freigegebenAm),
          regelVersionen: pos.map((p) => ({ referenz: p.referenz, bezeichnung: p.bezeichnung, regelVersion: 1, vertragVersion: 1 })),
        })
        .where(eq(findings.id, fundId));
    }
  }

  // Nächste Nummern wie in den Entwürfen: Leitfall CH-4187, nächster Export #12.
  await db.update(settings).set({ naechsteFundNr: data.naechsteFundNr }).where(eq(settings.id, 1));
  await db.execute(sql`select setval(pg_get_serial_sequence('exports', 'id'), ${data.naechsterExport - 1}, true)`);
}
