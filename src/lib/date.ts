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

/** Kalendertag + n Tage (YYYY-MM-DD, ohne Zeitzonen-Effekte). */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Versatz der Berliner Zeit gegenüber UTC in Minuten zu einem Zeitpunkt (60 oder 120). */
function berlinOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** „2026-11-03T08:42“ als Berliner Ortszeit → Zeitpunkt. null bei ungültiger Eingabe. */
export function berlinLocalToDate(local: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local.trim());
  if (!m) return null;
  const naive = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  if (Number.isNaN(naive)) return null;
  // Zweimal angleichen, damit Tage mit Zeitumstellung stimmen.
  let ts = naive - berlinOffsetMinutes(new Date(naive)) * 60000;
  ts = naive - berlinOffsetMinutes(new Date(ts)) * 60000;
  return new Date(ts);
}

/** Zeitpunkt → „2026-11-03T08:42“ in Berliner Ortszeit (für datetime-local-Felder). */
export function dateToBerlinLocal(at: Date): string {
  const shifted = new Date(at.getTime() + berlinOffsetMinutes(at) * 60000);
  return shifted.toISOString().slice(0, 16);
}

/** Zeitpunkt → „03.11. 08:42“ (Berlin). */
export function formatDateTimeShort(at: Date): string {
  const local = dateToBerlinLocal(at);
  return `${local.slice(8, 10)}.${local.slice(5, 7)}. ${local.slice(11, 16)}`;
}
