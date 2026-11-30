import "server-only";

/** Live, sobald ein API-Schlüssel gesetzt ist; sonst Mock (feste Antworten für den Beispielvertrag). */
export function aiMode(): "live" | "mock" {
  return process.env.ANTHROPIC_API_KEY ? "live" : "mock";
}

/** Standard laut Briefing: claude-sonnet-5-5, per ANTHROPIC_MODEL einstellbar. */
export function aiModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-5-5";
}

export function aiDailyLimit(): number {
  const n = Number(process.env.AI_DAILY_LIMIT ?? 50);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 50;
}
