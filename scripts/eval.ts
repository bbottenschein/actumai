// Messung der beiden KI-Aufgaben (Briefing Abschnitt 11).
//   npm run eval            – mit ANTHROPIC_API_KEY gegen das echte Modell, sonst Mock (Selbsttest)
// Regel-Extraktion: für jede fixtures/expected_rules_*.json (Feld „contract“: .txt oder .pdf).
// Zuordnung: die 14 Aktivitäten des Leitfalls gegen alle Mandate und Vorgänge der Beispieldaten.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import beispiel from "../fixtures/beispieldaten.json";
import leitfall from "../fixtures/activities/sonnenhof12.json";
import { assignActivities } from "@/lib/ai/assign";
import { aiMode, aiModel } from "@/lib/ai/config";
import { disableDailyLimitForEval } from "@/lib/ai/limit";
import { suggestRules } from "@/lib/ai/rules";
import { compareAssignments, compareRules, type ExpectedRule } from "@/lib/eval/compare";
import { pdfToPages } from "@/lib/import/pdf";

const ok = (b: boolean) => (b ? "✓" : "✗");

async function seitenAus(pfad: string): Promise<string[]> {
  if (pfad.endsWith(".pdf")) return (await pdfToPages(new Uint8Array(readFileSync(pfad)))).seiten;
  return [readFileSync(pfad, "utf8")];
}

async function regeln() {
  const dateien = readdirSync("fixtures").filter((f) => /^expected_rules_.+\.json$/.test(f)).sort();
  for (const datei of dateien) {
    const exp = JSON.parse(readFileSync(join("fixtures", datei), "utf8")) as { contract: string; rules: ExpectedRule[] };
    console.log(`\nRegel-Extraktion: ${exp.contract}`);
    const result = await suggestRules(await seitenAus(join("fixtures", exp.contract)));
    if (!result.ok) {
      console.log(`  Fehler: ${result.error}`);
      continue;
    }
    const r = compareRules(exp.rules, result.rules);
    for (const c of r.checks) {
      console.log(`  § ${c.ruleKey.padEnd(5)} gefunden ${ok(c.gefunden)}${c.gefunden ? `  ${c.falscheFelder.length ? `falsch: ${c.falscheFelder.join(", ")}` : "alle Felder ✓"}` : ""}`);
    }
    if (r.zusaetzlich.length) console.log(`  zusätzlich vorgeschlagen: § ${r.zusaetzlich.join(", § ")}`);
    if (result.verworfen.length) console.log(`  verworfen (Zitat/Plausibilität): ${result.verworfen.join("; ")}`);
    console.log(`  → ${r.korrekt} von ${r.gesamt} Regeln korrekt, ${r.zuKorrigieren} Felder mussten korrigiert werden`);
  }
}

async function zuordnung() {
  const mandates = beispiel.mandate.map((m) => ({ id: m.objektId, wegName: m.wegName, adresse: m.adresse, aliase: m.aliase }));
  const cases = [
    { ...leitfall.vorgang, mandateId: leitfall.mandat, kategorie: leitfall.vorgang.kategorie as "schaden" },
    ...beispiel.faelle.map((f) => ({
      id: f.id,
      titel: f.titel,
      mandateId: f.objektId,
      kategorie: f.kategorie as "schaden",
      schluesselwoerter: f.schluesselwoerter,
      schadennummern: "schadennummern" in f ? (f.schadennummern as string[]) : [],
    })),
  ].map((c) => ({ id: c.id, mandateId: c.mandateId, titel: c.titel, kategorie: c.kategorie, schluesselwoerter: c.schluesselwoerter, schadennummern: c.schadennummern }));
  const acts = leitfall.aktivitaeten.map((a) => ({
    id: `a-${a.nr}`,
    quelle: a.quelle,
    zeitpunkt: a.zeitpunkt,
    absender: a.absender,
    empfaenger: a.empfaenger,
    betreff: a.betreff,
    text: a.text,
  }));
  console.log(`\nZuordnung: ${acts.length} Aktivitäten des Leitfalls, ${mandates.length} Mandate, ${cases.length} Vorgänge`);
  const result = await assignActivities(acts, mandates, cases);
  if (!result.ok) {
    console.log(`  Fehler: ${result.error}`);
    return;
  }
  const r = compareAssignments(leitfall.aktivitaeten.map((a) => a.erwartet), result.assignments);
  r.checks.forEach((c, i) => {
    const a = leitfall.aktivitaeten[i];
    console.log(
      `  #${String(a.nr).padStart(2)} ${a.betreff.slice(0, 44).padEnd(44)} Vorgang ${ok(c.vorgangOk)}  Sicherheit ${ok(c.sicherheitOk)}${
        c.sicherheitOk ? "" : ` (erwartet ${c.erwartet.sicherheit}, ist ${c.ist?.sicherheit})`
      }`,
    );
  });
  console.log(`  → ${r.richtig} von ${r.gesamt} richtig zugeordnet, Sicherheitsstufe ${r.sicherheitRichtig} von ${r.gesamt} richtig`);
}

async function main() {
  disableDailyLimitForEval();
  console.log(`ActumAI-Eval · Modus ${aiMode()}${aiMode() === "live" ? ` (${aiModel()})` : " – Selbsttest ohne API-Schlüssel"}`);
  await regeln();
  await zuordnung();
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
