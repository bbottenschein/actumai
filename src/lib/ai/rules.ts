import "server-only";
import { withPageMarkers } from "@/lib/import/pdf";
import { structuredCall } from "./call";
import { aiMode } from "./config";
import {
  mockSuggestions,
  RULES_SYSTEM,
  type SanitizedRule,
  sanitizeSuggestions,
  SuggestionsSchema,
} from "./rule-suggestions";

export type RuleSuggestionResult =
  | { ok: true; rules: SanitizedRule[]; verworfen: string[]; modus: "live" | "mock" }
  | { ok: false; error: string };

/** KI-Aufgabe 6.1: schlägt Regeln aus dem Vertragstext vor. Die KI rechnet nie selbst. */
export async function suggestRules(seiten: string[]): Promise<RuleSuggestionResult> {
  const volltext = seiten.join("\n\n");

  if (aiMode() === "mock") {
    const raw = mockSuggestions(volltext);
    if (!raw) {
      return {
        ok: false,
        error:
          "Die KI ist nicht eingerichtet (kein API-Schlüssel) und kennt im Mock-Modus nur den Beispielvertrag. Lege die Regeln von Hand an.",
      };
    }
    return { ok: true, ...sanitizeSuggestions(raw, volltext), modus: "mock" };
  }

  const result = await structuredCall({
    label: "Regelvorschlag",
    system: RULES_SYSTEM,
    schema: SuggestionsSchema,
    effort: "medium",
    user: `Verwaltervertrag:\n\n${withPageMarkers(seiten)}`,
  });
  if (!result.ok) return result;
  return { ok: true, ...sanitizeSuggestions(result.data.regeln, volltext), modus: "live" };
}
