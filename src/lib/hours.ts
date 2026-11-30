/** Stunden-Eingabe → Minuten: „3,8“ → 228, „0,5“ → 30, „2“ → 120, „1:45“ → 105. null bei Unsinn. */
export function parseHoursToMinutes(input: string | null | undefined): number | null {
  const s = String(input ?? "").trim().replace(/\s*h$/i, "");
  if (s === "") return null;
  const hm = /^(\d{1,3}):(\d{2})$/.exec(s);
  if (hm) {
    const min = Number(hm[2]);
    return min < 60 ? Number(hm[1]) * 60 + min : null;
  }
  const dec = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(s);
  if (!dec) return null;
  const frac = (dec[2] ?? "").padEnd(2, "0"); // Hundertstel Stunden
  return Number(dec[1]) * 60 + Math.round((Number(frac) * 60) / 100);
}
