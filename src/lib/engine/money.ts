/** Ganzzahl-Rechnung für Geld und Mengen. Keine Kommazahlen. */

/** Kaufmännisch gerundete Division (0,5 wird aufgerundet) für nicht-negative Ganzzahlen. */
export function divRoundHalfUp(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator)) {
    throw new Error("divRoundHalfUp: nur ganze Zahlen");
  }
  if (numerator < 0 || denominator <= 0) throw new Error("divRoundHalfUp: nur nicht-negative Werte");
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** Betrag einer Zeitposition: Minuten × Stundensatz / 60, kaufmännisch auf Cent gerundet. */
export function zeitBetragCent(minuten: number, satzCentProStunde: number): number {
  return divRoundHalfUp(minuten * satzCentProStunde, 60);
}

/** Minuten → Stunden in Tausendsteln (228 → 3800). */
export function minutenZuMilliStunden(minuten: number): number {
  return divRoundHalfUp(minuten * 1000, 60);
}
