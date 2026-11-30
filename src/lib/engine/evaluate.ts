/**
 * Rechenlogik für einen Vorgang (PLAN.md › Rechenlogik, Briefing Abschnitt 5).
 *
 * Grundsätze:
 * - Nur bestätigte Regeln eines am Leistungsdatum gültigen Vertrags erzeugen Positionen.
 * - Die Software schätzt niemals Zeit: ohne Zeiteintrag keine Stundenposition.
 * - Bereits Abgerechnetes (ERP-Rechnung oder eigene Freigabe/Export) wird je Position ausgeschlossen.
 */
import { formatDate } from "@/lib/date";
import { formatStunden, formatTagMonat } from "@/lib/format";
import { minutenZuMilliStunden, zeitBetragCent } from "./money";
import type {
  EngineActivity,
  EngineContract,
  EngineInput,
  EngineResult,
  EngineRule,
  ProposedPosition,
  Pruefschritt,
} from "./types";

/** Zuordnungen, die als Beleg zählen. `pruefen` zählt, sperrt aber die Freigabe. */
const ZAEHLT = new Set(["sicher", "pruefen"]);

export function contractValidOn(c: EngineContract, datum: string): boolean {
  return c.gueltigVon <= datum && (c.gueltigBis === null || datum <= c.gueltigBis);
}

/** Bestätigte Regeln eines Vertrags, der am Datum gilt. */
function rulesValidOn(input: EngineInput, datum: string): EngineRule[] {
  const valid = new Set(input.contracts.filter((c) => contractValidOn(c, datum)).map((c) => c.id));
  return input.rules.filter((r) => r.status === "bestaetigt" && valid.has(r.contractId));
}

function findRule(input: EngineInput, datum: string, typ: "zeit" | "pauschale", kategorie: string) {
  return rulesValidOn(input, datum).find((r) => r.typ === typ && r.kategorie === kategorie) ?? null;
}

function pauschale(rule: EngineRule, act: EngineActivity, grundlage: string): ProposedPosition {
  const betrag = rule.betragCent ?? 0;
  return {
    ruleId: rule.id,
    ruleKey: rule.ruleKey,
    typ: "pauschale",
    kategorie: rule.kategorie,
    bezeichnung: rule.bezeichnung,
    grundlage: `§ ${rule.ruleKey} · ${grundlage}`,
    mengeMilli: 1000,
    einheit: "Stk.",
    satzCent: betrag,
    betragCent: betrag,
    minuten: null,
    activityId: act.id,
  };
}

/** Zeitraum für Prüfschritt 2; wird nur mit mindestens einem Datum aufgerufen. */
function dateRange(dates: string[]): string {
  const sorted = [...dates].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (first === last) return formatDate(first);
  const sameYear = first.slice(0, 4) === last.slice(0, 4);
  return sameYear ? `${formatTagMonat(first)}–${formatDate(last)}` : `${formatDate(first)}–${formatDate(last)}`;
}

export function evaluateCase(input: EngineInput): EngineResult {
  const { fall } = input;

  // Aktivitäten, die diesem Vorgang zugeordnet sind und als Beleg zählen.
  const acts = input.activities
    .filter((a) => a.caseId === fall.id && ZAEHLT.has(a.sicherheit))
    .sort((a, b) => a.zeitpunkt.localeCompare(b.zeitpunkt));

  const candidates: ProposedPosition[] = [];

  // --- Pauschalen -----------------------------------------------------------
  // Ortstermin: eine Position je durchgeführtem Termin außerhalb der Regelbetreuung (PLAN F2).
  for (const a of acts) {
    if (a.quelle !== "kalender" || !a.flags.durchgefuehrt || a.flags.regelbetreuung) continue;
    const rule = findRule(input, a.datum, "pauschale", "ortstermin");
    if (rule) candidates.push(pauschale(rule, a, `Termin ${formatTagMonat(a.datum)}`));
  }

  // Beirat: höchstens eine Position je Vorgang, belegt durch das erste Protokoll (PLAN F1).
  const beiratAct = acts.find((a) => a.quelle === "protokoll" && a.flags.beirat_ausserordentlich);
  if (beiratAct) {
    const rule = findRule(input, beiratAct.datum, "pauschale", "beirat");
    if (rule) candidates.push(pauschale(rule, beiratAct, `Protokoll ${formatTagMonat(beiratAct.datum)}`));
  }

  // Übrige Pauschalen (z. B. Eigentümerversammlung, Mahnlauf): eine Position je Vorgang der
  // passenden Kategorie, belegt durch die erste zugeordnete Aktivität.
  if (fall.kategorie !== "ortstermin" && fall.kategorie !== "beirat" && acts.length > 0) {
    const first = acts[0];
    const rule = findRule(input, first.datum, "pauschale", fall.kategorie);
    if (rule) candidates.push(pauschale(rule, first, `Vorgang ab ${formatTagMonat(first.datum)}`));
  }

  // --- Zeitregel ------------------------------------------------------------
  // Gilt für die Kategorie des Vorgangs; maßgeblich ist der Vertrag am ersten Leistungstag.
  const zeitDatum = acts[0]?.datum ?? null;
  const zeitRule = zeitDatum ? findRule(input, zeitDatum, "zeit", fall.kategorie) : null;
  const entries = zeitRule ? input.timeEntries.filter((t) => t.kategorie === zeitRule.kategorie) : [];
  const minutenGesamt = entries.reduce((sum, t) => sum + t.minuten, 0);
  let zeitFehlt = false;
  let zeitDetail = "nicht nötig (nur Pauschalen)";

  if (zeitRule) {
    const schwelle = zeitRule.triggerMin ?? 0;
    const personen = entries.map((t) => `${t.person} · ${formatTagMonat(t.erfasstAm)}`).join(", ");
    if (entries.length === 0) {
      zeitFehlt = true;
      zeitDetail = "Zeit fehlt – bitte im Vorgang eintragen";
    } else if (minutenGesamt <= schwelle) {
      zeitDetail = `${formatStunden(minutenGesamt)} (${personen}) – Schwelle von ${schwelle} Min. nicht überschritten`;
    } else {
      const minuten = zeitRule.basis === "ueberschreitung" ? minutenGesamt - schwelle : minutenGesamt;
      const satz = zeitRule.satzCent ?? 0;
      candidates.unshift({
        ruleId: zeitRule.id,
        ruleKey: zeitRule.ruleKey,
        typ: "zeit",
        kategorie: zeitRule.kategorie,
        bezeichnung: zeitRule.bezeichnung,
        grundlage:
          zeitRule.basis === "ueberschreitung"
            ? `§ ${zeitRule.ruleKey} · Überschreitung von ${schwelle} Min.`
            : `§ ${zeitRule.ruleKey} · > ${schwelle} Min. erfüllt`,
        mengeMilli: minutenZuMilliStunden(minuten),
        einheit: "h",
        satzCent: satz,
        betragCent: zeitBetragCent(minuten, satz),
        minuten,
        activityId: null,
      });
      zeitDetail = `${formatStunden(minutenGesamt)} (${personen}), ohne Ortstermin und Beirat`;
    }
  }

  // --- Schon abgerechnet? (je Position, PLAN F3) -----------------------------
  const erpTreffer = new Map<string, string>(); // ruleKey → Rechnungsnummer
  for (const line of input.invoiceLines) {
    if (line.caseRef === fall.id) erpTreffer.set(line.ruleKey, line.rechnungsnr);
  }
  const ausgeschlossen: string[] = [];
  const positions = candidates.filter((p) => {
    const rechnung = erpTreffer.get(p.ruleKey);
    if (rechnung) {
      ausgeschlossen.push(`Rechnung ${rechnung}`);
      return false;
    }
    const frozen = input.frozen.find((f) => {
      if (f.ruleKey !== p.ruleKey) return false;
      // Zeit und Beirat gibt es nur einmal je Vorgang; Ortstermine je Termin.
      if (p.typ === "zeit" || p.kategorie === "beirat") return true;
      if (p.kategorie === "ortstermin") return f.activityId === p.activityId;
      return true; // übrige Pauschalen: einmal je Vorgang
    });
    if (frozen) {
      ausgeschlossen.push(frozen.exportId ? `Export #${frozen.exportId}` : `Fund ${frozen.findingId}`);
      return false;
    }
    return true;
  });
  // Ist die Zeitposition schon abgerechnet, wartet der Vorgang nicht mehr auf Zeit (PLAN F11).
  if (zeitFehlt && zeitRule && input.frozen.some((f) => f.typ === "zeit" && f.ruleKey === zeitRule.ruleKey)) {
    zeitFehlt = false;
  }

  // --- Prüfschritte ---------------------------------------------------------
  const dates = acts.map((a) => a.datum);
  const outside = acts.filter((a) => !input.contracts.some((c) => contractValidOn(c, a.datum)));
  const versionen = [
    ...new Set(
      input.contracts.filter((c) => acts.some((a) => contractValidOn(c, a.datum))).map((c) => c.version),
    ),
  ];
  const fremdesMandat = acts.filter((a) => a.mandateId !== fall.mandateId);
  const zuPruefen = acts.filter((a) => a.sicherheit === "pruefen");
  const termine = acts.filter((a) => a.quelle === "kalender");

  const pruefschritte: Pruefschritt[] = [
    {
      key: "weg",
      titel: "WEG eindeutig",
      ok: fremdesMandat.length === 0,
      detail:
        fremdesMandat.length === 0
          ? fall.mandatLabel
          : `${fremdesMandat.length} Aktivität(en) gehören zu einem anderen Mandat`,
    },
    {
      key: "vertrag",
      titel: "Vertrag gültig",
      ok: acts.length > 0 && outside.length === 0,
      detail:
        acts.length === 0
          ? "keine zugeordneten Aktivitäten"
          : outside.length > 0
            ? `kein gültiger Vertrag am ${outside.map((a) => formatDate(a.datum)).join(", ")}`
            : `gültig am ${dateRange(dates)} (Version ${versionen.join(", ")})`,
    },
    {
      key: "beleg",
      titel: "Leistung belegt",
      ok: acts.length > 0 && zuPruefen.length === 0,
      detail:
        zuPruefen.length > 0
          ? `${zuPruefen.length} Zuordnung(en) „bitte prüfen“ – erst bestätigen`
          : `${acts.length} ${acts.length === 1 ? "Quelle" : "Quellen"}${
              termine.length > 0
                ? termine.every((t) => t.flags.durchgefuehrt)
                  ? ", Termin durchgeführt"
                  : ", Termin nicht durchgeführt"
                : ""
            }`,
    },
    {
      key: "zeit",
      titel: "Zeit bestätigt",
      ok: !zeitFehlt,
      detail: zeitDetail,
    },
    {
      key: "abgerechnet",
      titel: "Nicht abgerechnet",
      ok: !(positions.length === 0 && ausgeschlossen.length > 0),
      detail:
        positions.length === 0 && ausgeschlossen.length > 0
          ? `bereits berechnet (${[...new Set(ausgeschlossen)].join(", ")})`
          : ausgeschlossen.length > 0
            ? `Neues ist offen; schon berechnet: ${[...new Set(ausgeschlossen)].join(", ")}`
            : `keine passende Position im ERP${input.erpStand ? `-Export vom ${formatDate(input.erpStand)}` : ""}`,
    },
  ];

  // --- Ergebnis -------------------------------------------------------------
  const summeCent = positions.reduce((s, p) => s + p.betragCent, 0);

  if (positions.length === 0 && ausgeschlossen.length > 0 && !zeitFehlt) {
    return {
      kind: "fund",
      status: "verworfen",
      wartegrund: null,
      verwurfsgrund: `bereits berechnet (${[...new Set(ausgeschlossen)].join(", ")})`,
      positions: [],
      summeCent: 0,
      zeitOffen: false,
      pruefschritte,
      freigabeMoeglich: false,
    };
  }

  // Ein Fund entsteht, wenn es etwas abzurechnen gibt, Zeit fehlt oder eine Leistung außerhalb
  // der Vertragslaufzeit liegt (PLAN F7: dann mit rotem Prüfschritt statt still nichts).
  const outsideQualifies = outside.some(
    (a) =>
      (a.quelle === "kalender" && a.flags.durchgefuehrt && !a.flags.regelbetreuung) ||
      (a.quelle === "protokoll" && a.flags.beirat_ausserordentlich),
  );
  if (positions.length === 0 && !zeitFehlt && !outsideQualifies) {
    return {
      kind: "nichts",
      grund: zeitRule && entries.length > 0 ? "Schwelle nicht erreicht" : "keine passende bestätigte Regel",
    };
  }

  const allOk = pruefschritte.every((s) => s.ok);
  return {
    kind: "fund",
    status: zeitFehlt ? "wartet" : "neu",
    wartegrund: zeitFehlt ? "zeit_fehlt" : null,
    verwurfsgrund: null,
    positions,
    summeCent,
    zeitOffen: zeitFehlt,
    pruefschritte,
    freigabeMoeglich: allOk && positions.length > 0 && !zeitFehlt,
  };
}
