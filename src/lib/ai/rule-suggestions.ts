/**
 * KI-Aufgabe 6.1: Vertragsklauseln → Regelvorschläge (Briefing Abschnitt 6.1).
 * Hier nur das Ausgabe-Schema und die Absicherung – rein und getestet. Der eigentliche
 * Aufruf steht in rules.ts.
 */
import { z } from "zod";
import expected from "../../../fixtures/expected_rules_sonnenhof12.json";

const KATEGORIE = z.enum(["schaden", "ortstermin", "beirat", "etv", "mahnwesen"]);

export const SuggestionSchema = z.object({
  rule_key: z.string().describe("Klausel-Nummer, z. B. „5.3“"),
  bezeichnung: z.string().describe("Kurzer deutscher Name der Leistung, z. B. „Schadenskoordination“"),
  typ: z.enum(["zeit", "pauschale"]).nullable(),
  trigger_min: z.number().int().nullable().describe("Schwelle in Minuten bei Zeitregeln, sonst null"),
  basis: z.enum(["gesamt", "ueberschreitung"]).nullable(),
  satz_cent: z.number().int().nullable().describe("Stundensatz netto in Cent bei Zeitregeln (78,00 € → 7800)"),
  betrag_cent: z.number().int().nullable().describe("Pauschale netto in Cent (85,00 € → 8500)"),
  kategorie: KATEGORIE.nullable(),
  bedingung_text: z.string().describe("Bedingung in einem kurzen Satz; Unklarheiten hier benennen"),
  quelle_klausel_text: z.string().describe("Klauseltext wörtlich aus dem Vertrag, ohne Nummer"),
  quelle_seite: z.number().int().nullable().describe("Seite laut Seitenmarke, sonst null"),
  status: z.enum(["vorgeschlagen", "gesperrt"]),
  sperrgrund: z.string().nullable().describe("Nur bei gesperrt: warum"),
});

export const SuggestionsSchema = z.object({ regeln: z.array(SuggestionSchema) });

export type Suggestion = z.infer<typeof SuggestionSchema>;

export const RULES_SYSTEM = `Du liest Verwalterverträge deutscher WEG-Verwaltungen und findest Klauseln zur Sondervergütung: besondere Leistungen, die zusätzlich zur Grundvergütung bezahlt werden. Gib für jede solche Klausel genau eine Regel aus.

So entscheidest du:
- Nur Klauseln mit festem Satz oder Betrag und klarer Bedingung bekommen status "vorgeschlagen".
- Weiche Klauseln wie „angemessene Vergütung nach Absprache“ bekommen status "gesperrt" mit kurzer Begründung in "sperrgrund"; typ, kategorie und Beträge sind dann null.
- Zeitregeln („übersteigt der Aufwand X Minuten“): trigger_min = X. basis = "gesamt", wenn danach der gesamte Aufwand vergütet wird, "ueberschreitung", wenn nur die Zeit über der Schwelle. Ist das nicht eindeutig, basis = null und die Unklarheit in "bedingung_text" benennen.
- Beträge netto als ganze Cent: 78,00 € → 7800.
- kategorie: "schaden" (Versicherungs-, Wasser-, Sturmschäden, Koordination von Instandsetzungen), "ortstermin", "beirat", "etv" (zusätzliche Eigentümerversammlung), "mahnwesen". Passt keine, status "gesperrt" mit sperrgrund „Kategorie im Prototyp nicht abgebildet“.
- quelle_klausel_text: der Klauseltext wörtlich aus dem Vertrag, ohne die Nummer davor. Nichts umformulieren oder kürzen.
- quelle_seite aus den Seitenmarken „=== Seite N von M ===“; ohne Seitenmarken null.
- Klauseln ohne eigene Vergütung (Umsatzsteuer-Hinweis, Abrechnungsturnus, Ausschlüsse) gibst du nicht aus.
- Erfinde nichts, was nicht im Text steht. Gibt es keine passende Klausel, gib eine leere Liste aus.`;

/** Für den Abgleich: Leerraum vereinheitlichen, Anführungszeichen angleichen, Kleinschreibung. */
export function normalizeForMatch(s: string): string {
  return s
    .replace(/[„“”"]/g, '"')
    .replace(/[‚‘’']/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export type SanitizedRule = {
  ruleKey: string;
  bezeichnung: string;
  typ: "zeit" | "pauschale" | null;
  kategorie: z.infer<typeof KATEGORIE> | null;
  triggerMin: number | null;
  basis: "gesamt" | "ueberschreitung" | null;
  satzCent: number | null;
  betragCent: number | null;
  bedingungText: string;
  quelleKlauselText: string;
  quelleSeite: number | null;
  status: "vorgeschlagen" | "gesperrt";
  sperrgrund: string | null;
};

/**
 * Prüft die KI-Vorschläge gegen den Vertragstext:
 * - Das Zitat muss wörtlich im Vertrag stehen, sonst wird der Vorschlag verworfen.
 * - Unvollständige „vorgeschlagen“-Regeln (ohne Typ, Kategorie oder Betrag) werden gesperrt.
 * - Negative oder unplausible Zahlen werden verworfen.
 */
export function sanitizeSuggestions(raw: Suggestion[], volltext: string) {
  const haystack = normalizeForMatch(volltext);
  const rules: SanitizedRule[] = [];
  const verworfen: string[] = [];
  const keys = new Set<string>();

  for (const s of raw) {
    const ruleKey = s.rule_key.replace(/^§\s*/, "").trim();
    const zitat = s.quelle_klausel_text.replace(new RegExp(`^${ruleKey.replace(/\./g, "\\.")}\\s+`), "").trim();
    if (!ruleKey || keys.has(ruleKey)) {
      verworfen.push(`§ ${ruleKey || "?"}: doppelt oder ohne Nummer`);
      continue;
    }
    if (zitat.length < 10 || !haystack.includes(normalizeForMatch(zitat))) {
      verworfen.push(`§ ${ruleKey}: Zitat steht so nicht im Vertrag`);
      continue;
    }
    const zahlen = [s.trigger_min, s.satz_cent, s.betrag_cent, s.quelle_seite].filter((n) => n !== null) as number[];
    if (zahlen.some((n) => n < 0 || n > 100_000_000)) {
      verworfen.push(`§ ${ruleKey}: unplausible Zahl`);
      continue;
    }
    keys.add(ruleKey);

    let status = s.status;
    let sperrgrund = s.status === "gesperrt" ? (s.sperrgrund?.trim() || "Keine klare Vergütungsregel.") : null;
    const fehlt =
      !s.typ || !s.kategorie || (s.typ === "zeit" ? !s.satz_cent : !s.betrag_cent);
    if (status === "vorgeschlagen" && fehlt) {
      status = "gesperrt";
      sperrgrund = "Kein fester Satz oder keine klare Bedingung erkannt.";
    }
    const zeit = s.typ === "zeit";
    rules.push({
      ruleKey,
      bezeichnung: s.bezeichnung.trim().slice(0, 80) || `Klausel ${ruleKey}`,
      typ: status === "gesperrt" ? null : s.typ,
      kategorie: status === "gesperrt" ? null : s.kategorie,
      triggerMin: status === "gesperrt" || !zeit ? null : s.trigger_min,
      basis: status === "gesperrt" || !zeit ? null : s.basis,
      satzCent: status === "gesperrt" || !zeit ? null : s.satz_cent,
      betragCent: status === "gesperrt" || zeit ? null : s.betrag_cent,
      bedingungText: s.bedingung_text.trim(),
      quelleKlauselText: zitat,
      quelleSeite: s.quelle_seite,
      status,
      sperrgrund,
    });
  }
  return { rules, verworfen };
}

/** Mock-Modus: kennt nur den Beispielvertrag Sonnenhof 12. */
export function mockSuggestions(volltext: string): Suggestion[] | null {
  const haystack = normalizeForMatch(volltext);
  const rules = expected.rules as Suggestion[];
  const passt = rules.every((r) => haystack.includes(normalizeForMatch(r.quelle_klausel_text)));
  return passt ? rules : null;
}
