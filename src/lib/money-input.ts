/** Euro-Eingaben aus Formularen ↔ Cent. Akzeptiert „78“, „78,5“, „78,00“, „1.234,56“, „78.00“, „78 €“. */
export function parseEuroToCent(input: string | null | undefined): number | null {
  if (input == null) return null;
  let s = String(input).replace(/€|EUR/gi, "").replace(/\s/g, "");
  if (s === "") return null;
  if (/^\d+\.\d{1,2}$/.test(s)) s = s.replace(".", ","); // „78.00“ als Dezimalpunkt
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(s)) return null;
  const [euro, cent = ""] = s.replace(/\./g, "").split(",");
  const value = Number(euro) * 100 + Number(cent.padEnd(2, "0"));
  return Number.isSafeInteger(value) ? value : null;
}

/** 7800 → „78,00“ (für Formularfelder, ohne Tausenderpunkt). */
export function centToInput(cent: number | null | undefined): string {
  if (cent == null) return "";
  return `${Math.floor(cent / 100)},${String(cent % 100).padStart(2, "0")}`;
}
