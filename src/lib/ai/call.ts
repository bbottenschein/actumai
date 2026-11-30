import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { aiModel } from "./config";
import { consumeAiCall } from "./limit";

export type AiCallResult<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * Ein strukturierter Claude-Aufruf mit Tageslimit, serverseitiger Ausweichlösung bei
 * Ablehnung und Zod-geprüfter Ausgabe. Ungültige Antworten werden nie übernommen.
 */
export async function structuredCall<S extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: S;
  effort: "low" | "medium" | "high";
  maxTokens?: number;
  label: string;
}): Promise<AiCallResult<z.infer<S>>> {
  if (!(await consumeAiCall())) {
    return { ok: false, error: "Das Tageslimit für KI-Aufrufe ist erreicht. Morgen geht es weiter." };
  }
  try {
    const client = new Anthropic();
    const message = await client.beta.messages.parse({
      model: aiModel(),
      max_tokens: opts.maxTokens ?? 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
      system: opts.system,
      messages: [{ role: "user", content: opts.user }],
    });
    if (message.stop_reason === "refusal") return { ok: false, error: "Die KI hat die Anfrage abgelehnt." };
    if (message.stop_reason === "max_tokens") return { ok: false, error: "Die Antwort der KI war zu lang und wurde abgeschnitten." };
    if (!message.parsed_output) return { ok: false, error: "Die Antwort der KI war ungültig und wurde verworfen." };
    return { ok: true, data: message.parsed_output as z.infer<S> };
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return { ok: false, error: "Der API-Schlüssel wurde abgelehnt." };
    if (error instanceof Anthropic.RateLimitError) return { ok: false, error: "Die KI ist gerade ausgelastet. Bitte gleich noch einmal versuchen." };
    if (error instanceof Anthropic.APIError) {
      console.error(`[ki] ${opts.label} fehlgeschlagen`, error.status, error.message);
      return { ok: false, error: `Die KI ist nicht erreichbar (Fehler ${error.status ?? "unbekannt"}).` };
    }
    console.error(`[ki] ${opts.label} fehlgeschlagen`, error);
    return { ok: false, error: "Die Antwort der KI war ungültig und wurde verworfen." };
  }
}
