/** Anzeige-Formate (de-DE). Rechnen nur mit Ganzzahlen, formatieren erst hier. */

function grouped(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 43040 → „430,40“ (ohne Währung, z. B. für CSV). */
export function formatCentPlain(cent: number): string {
  const sign = cent < 0 ? "-" : "";
  const abs = Math.abs(cent);
  return `${sign}${grouped(Math.floor(abs / 100))},${String(abs % 100).padStart(2, "0")}`;
}

/** 43040 → „430,40 €“. */
export function formatCent(cent: number): string {
  return `${formatCentPlain(cent)} €`;
}

/** Menge in Tausendsteln mit höchstens 2 Nachkommastellen: 3800 → „3,8“, 3817 → „3,82“, 1000 → „1“. */
export function formatMenge(mengeMilli: number): string {
  const hundredths = Math.floor((mengeMilli + 5) / 10); // kaufmännisch auf 2 Stellen
  const whole = Math.floor(hundredths / 100);
  const frac = String(hundredths % 100).padStart(2, "0").replace(/0+$/, "");
  return frac ? `${grouped(whole)},${frac}` : grouped(whole);
}

/** Minuten → „3,8 h“. */
export function formatStunden(minuten: number): string {
  const milli = Math.floor((2 * minuten * 1000 + 60) / 120);
  return `${formatMenge(milli)} h`;
}

/** „2026-11-03“ → „03.11.“ */
export function formatTagMonat(isoDate: string): string {
  const [, m, d] = isoDate.slice(0, 10).split("-");
  return `${d}.${m}.`;
}
