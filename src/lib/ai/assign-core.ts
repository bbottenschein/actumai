/**
 * KI-Aufgabe 6.2: Aktivität → Mandat und Vorgang zuordnen (Briefing 6.2, PLAN E7/E13).
 * Hier rein und getestet: Ein-/Ausgabeformat, die Mock-Heuristik und die Prüfung der
 * KI-Antwort. Der Aufruf selbst steht in assign.ts.
 */
import { z } from "zod";
import type { RuleKategorie } from "@/lib/db/schema";

export type AssignMandate = { id: string; wegName: string; adresse: string; aliase: string[] };
export type AssignCase = {
  id: string;
  mandateId: string;
  titel: string;
  kategorie: RuleKategorie;
  schluesselwoerter: string[];
  schadennummern: string[];
};
export type AssignActivity = {
  id: string;
  quelle: string;
  zeitpunkt: string;
  absender: string;
  empfaenger: string;
  betreff: string;
  text: string;
};

export type Assignment = {
  activityId: string;
  mandateId: string | null;
  caseId: string | null;
  sicherheit: "sicher" | "pruefen" | "anderer_vorgang" | "offen";
  grund: string;
  neuerVorgang: { titel: string; kategorie: RuleKategorie; grund: string } | null;
};

const KATEGORIEN = ["schaden", "ortstermin", "beirat", "etv", "mahnwesen"] as const;

// ---------------------------------------------------------------------------
// Mock-Heuristik: Schadennummer → Adresse/Alias → Stichwörter; „Hausgeld“ → anderer Vorgang.
// ---------------------------------------------------------------------------

const lc = (s: string) => s.toLowerCase();

/** Namen, unter denen eine WEG im Text vorkommen kann (Name, Aliase, Straße der Adresse). */
function mandateNames(m: AssignMandate): string[] {
  const strasse = m.adresse.split(",")[0]?.trim() ?? "";
  return [m.wegName, ...m.aliase, strasse].filter((n) => n.trim().length >= 4);
}

function caseKeywords(c: AssignCase): string[] {
  const ausTitel = c.titel.split(/[\s,/–-]+/).filter((w) => w.length >= 6);
  return [...new Set([...c.schluesselwoerter, ...ausTitel].filter((k) => k.trim().length >= 4))];
}

export function guessKategorie(text: string): RuleKategorie {
  const t = lc(text);
  if (/eigentümerversammlung|etv\b/.test(t)) return "etv";
  if (/mahn|sonderumlage|zahlungserinnerung/.test(t)) return "mahnwesen";
  if (/beirat/.test(t)) return "beirat";
  if (/ortstermin|begehung|besichtigung/.test(t)) return "ortstermin";
  return "schaden";
}

export function assignHeuristic(
  activities: AssignActivity[],
  mandates: AssignMandate[],
  cases: AssignCase[],
): Assignment[] {
  return activities.map((a) => {
    const text = lc([a.betreff, a.text, a.absender, a.empfaenger].join(" "));
    const base = { activityId: a.id, neuerVorgang: null };

    // 1. Schadennummer – eindeutig.
    for (const c of cases) {
      const nr = c.schadennummern.find((n) => n && text.includes(lc(n)));
      if (nr) return { ...base, mandateId: c.mandateId, caseId: c.id, sicherheit: "sicher", grund: `Schadennummer ${nr}` };
    }

    // 2. WEG über Name, Alias oder Straße.
    const treffer = mandates
      .map((m) => ({ m, name: mandateNames(m).find((n) => text.includes(lc(n))) }))
      .filter((t): t is { m: AssignMandate; name: string } => Boolean(t.name));
    const mandat = treffer.length === 1 ? treffer[0] : null;

    // 3. Hausgeld ist ein eigenes Thema, kein Sondervergütungs-Vorgang.
    if (/hausgeld/.test(text)) {
      return {
        ...base,
        mandateId: mandat?.m.id ?? null,
        caseId: null,
        sicherheit: "anderer_vorgang",
        grund: "Thema Hausgeldabrechnung – gehört zu keinem dieser Vorgänge",
      };
    }

    // 4. Stichwörter der Vorgänge (bei bekannter WEG nur deren Vorgänge).
    const kandidaten = (mandat ? cases.filter((c) => c.mandateId === mandat.m.id) : cases)
      .map((c) => ({ c, kw: caseKeywords(c).filter((k) => text.includes(lc(k))) }))
      .filter((k) => k.kw.length > 0)
      .sort((x, y) => y.kw.length - x.kw.length);
    const best = kandidaten[0];
    if (best && (kandidaten.length === 1 || kandidaten[1].kw.length < best.kw.length)) {
      if (mandat) {
        return {
          ...base,
          mandateId: mandat.m.id,
          caseId: best.c.id,
          sicherheit: "sicher",
          grund: `Adresse „${mandat.name}“ und Stichwort „${best.kw[0]}“`,
        };
      }
      return {
        ...base,
        mandateId: best.c.mandateId,
        caseId: best.c.id,
        sicherheit: "pruefen",
        grund: `nur Stichwort „${best.kw[0]}“ im Text, keine Adresse`,
      };
    }

    // 5. WEG erkannt, aber kein passender Vorgang → neuen Vorgang vorschlagen.
    if (mandat) {
      return {
        ...base,
        mandateId: mandat.m.id,
        caseId: null,
        sicherheit: "offen",
        grund: `WEG „${mandat.name}“ erkannt, aber kein passender Vorgang`,
        neuerVorgang: {
          titel: (a.betreff || "Neuer Vorgang").slice(0, 80),
          kategorie: guessKategorie(text),
          grund: "kein offener Vorgang passt",
        },
      };
    }
    return { ...base, mandateId: null, caseId: null, sicherheit: "offen", grund: "keine WEG erkannt" };
  });
}

// ---------------------------------------------------------------------------
// Live-KI: Ausgabeformat und Prüfung
// ---------------------------------------------------------------------------

export const AssignOutputSchema = z.object({
  zuordnungen: z.array(
    z.object({
      activity_id: z.string(),
      mandate_id: z.string().nullable().describe("ID der WEG oder null, wenn keine erkennbar ist"),
      case_id: z.string().nullable().describe("ID des passenden offenen Vorgangs oder null"),
      sicherheit: z
        .enum(["sicher", "pruefen", "anderer_vorgang", "offen"])
        .describe("sicher: eindeutiger Beleg; pruefen: nur schwacher Hinweis; anderer_vorgang: gehört zu keinem dieser Vorgänge; offen: unklar"),
      grund: z.string().describe("Ein kurzer Satz: woran die Zuordnung erkannt wurde"),
      neuer_vorgang: z
        .object({ titel: z.string(), kategorie: z.enum(KATEGORIEN) })
        .nullable()
        .describe("Nur wenn die WEG klar ist, aber kein Vorgang passt und es nach Sondervergütung aussieht"),
    }),
  ),
});

export type AssignOutput = z.infer<typeof AssignOutputSchema>;

export const ASSIGN_SYSTEM = `Du ordnest Posteingang einer WEG-Hausverwaltung zu: E-Mails, Telefonnotizen, Kalendertermine und Protokolle. Für jede Aktivität bestimmst du die WEG (mandate_id) und den passenden offenen Vorgang (case_id).

So entscheidest du:
- Eine Schadennummer oder ein Aktenzeichen, das bei einem Vorgang hinterlegt ist, ist ein eindeutiger Beleg: sicherheit "sicher".
- Adresse, WEG-Name oder Alias und ein passendes Thema: "sicher".
- Nur ein schwacher Hinweis (z. B. nur ein Stichwort im Betreff, keine Adresse): "pruefen".
- Gehört die Aktivität erkennbar zu einem anderen Thema dieser WEG (z. B. Hausgeldabrechnung, allgemeine Anfragen), ohne zu einem der Vorgänge zu passen: "anderer_vorgang", case_id null.
- Passt kein Vorgang, die WEG ist aber klar und es geht um eine Leistung wie Schaden, Ortstermin, Beiratsabstimmung, Eigentümerversammlung oder Mahnlauf: case_id null, sicherheit "offen", neuer_vorgang mit kurzem Titel und Kategorie.
- Verwende nur IDs aus der Eingabe. Erfinde keine Vorgänge oder Nummern. "grund" ist ein kurzer deutscher Satz.
- Gib für jede Aktivität genau einen Eintrag aus.`;

/**
 * Prüft die KI-Antwort: nur bekannte IDs, Vorgang passt zur WEG, jede Aktivität genau einmal.
 * Ungültige Einträge werden zu „offen“ mit Begründung – nie stillschweigend übernommen.
 */
export function validateAssignments(
  output: AssignOutput,
  activities: AssignActivity[],
  mandates: AssignMandate[],
  cases: AssignCase[],
): Assignment[] {
  const mandateIds = new Set(mandates.map((m) => m.id));
  const caseById = new Map(cases.map((c) => [c.id, c]));
  const byActivity = new Map<string, AssignOutput["zuordnungen"][number]>();
  for (const z of output.zuordnungen) if (!byActivity.has(z.activity_id)) byActivity.set(z.activity_id, z);

  return activities.map((a): Assignment => {
    const z = byActivity.get(a.id);
    const offen = (grund: string): Assignment => ({
      activityId: a.id,
      mandateId: null,
      caseId: null,
      sicherheit: "offen",
      grund,
      neuerVorgang: null,
    });
    if (!z) return offen("Die KI hat diese Aktivität nicht zugeordnet.");
    const mandateId = z.mandate_id && mandateIds.has(z.mandate_id) ? z.mandate_id : null;
    if (z.mandate_id && !mandateId) return offen("Die KI nannte eine unbekannte WEG.");

    if (z.case_id) {
      const c = caseById.get(z.case_id);
      if (!c) return offen("Die KI nannte einen unbekannten Vorgang.");
      if (mandateId && c.mandateId !== mandateId) return offen("Vorgang und WEG passen nicht zusammen.");
      const sicherheit = z.sicherheit === "pruefen" ? "pruefen" : "sicher";
      return { activityId: a.id, mandateId: c.mandateId, caseId: c.id, sicherheit, grund: z.grund, neuerVorgang: null };
    }
    if (z.sicherheit === "anderer_vorgang") {
      return { activityId: a.id, mandateId, caseId: null, sicherheit: "anderer_vorgang", grund: z.grund, neuerVorgang: null };
    }
    return {
      activityId: a.id,
      mandateId,
      caseId: null,
      sicherheit: "offen",
      grund: z.grund,
      neuerVorgang:
        mandateId && z.neuer_vorgang
          ? { titel: z.neuer_vorgang.titel.slice(0, 80), kategorie: z.neuer_vorgang.kategorie, grund: z.grund }
          : null,
    };
  });
}
