/** Datumshelfer. Alle Tagesgrenzen gelten in Europe/Berlin. */
const TZ = "Europe/Berlin";

/** Kalendertag (YYYY-MM-DD) in Berlin für einen Zeitpunkt. */
export function berlinDate(at: Date = new Date()): string {
  // en-CA formatiert als YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

/** YYYY-MM-DD → „03.11.2026“. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}
