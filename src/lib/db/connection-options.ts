/**
 * Verbindungsoptionen für postgres.js. Lokal ohne SSL, sonst (Supabase) mit SSL.
 * Supabase-Pooler (Session/Transaction) unterstützen keine Prepared Statements.
 */
export function connectionOptions(url: string) {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  const lokal = host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "";
  return {
    prepare: false,
    ssl: lokal ? (false as const) : ("require" as const),
  };
}
