import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { withPageMarkers } from "@/lib/import/pdf";
import { aiMode, aiModel } from "./config";
import { consumeAiCall } from "./limit";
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

  if (!(await consumeAiCall())) {
    return { ok: false, error: "Das Tageslimit für KI-Aufrufe ist erreicht. Morgen geht es weiter." };
  }

  try {
    const client = new Anthropic();
    const message = await client.beta.messages.parse({
      model: aiModel(),
      max_tokens: 16000,
      // Lehnt das Modell ab, springt serverseitig ein anderes ein.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(SuggestionsSchema) },
      system: RULES_SYSTEM,
      messages: [{ role: "user", content: `Verwaltervertrag:\n\n${withPageMarkers(seiten)}` }],
    });
    if (message.stop_reason === "refusal") {
      return { ok: false, error: "Die KI hat die Anfrage abgelehnt. Bitte die Regeln von Hand anlegen." };
    }
    if (message.stop_reason === "max_tokens") {
      return { ok: false, error: "Die Antwort der KI war zu lang und wurde abgeschnitten. Bitte einen kürzeren Ausschnitt verwenden." };
    }
    const parsed = message.parsed_output;
    if (!parsed) return { ok: false, error: "Die Antwort der KI war ungültig und wurde verworfen." };
    return { ok: true, ...sanitizeSuggestions(parsed.regeln, volltext), modus: "live" };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return { ok: false, error: "Der API-Schlüssel wurde abgelehnt." };
    }
    if (error instanceof Anthropic.RateLimitError) {
      return { ok: false, error: "Die KI ist gerade ausgelastet. Bitte gleich noch einmal versuchen." };
    }
    if (error instanceof Anthropic.APIError) {
      console.error("[ki] Regelvorschlag fehlgeschlagen", error.status, error.message);
      return { ok: false, error: `Die KI ist nicht erreichbar (Fehler ${error.status ?? "unbekannt"}).` };
    }
    console.error("[ki] Regelvorschlag fehlgeschlagen", error);
    return { ok: false, error: "Die Antwort der KI war ungültig und wurde verworfen." };
  }
}
