/** Gemeinsame Klassen, damit Knöpfe und Felder überall gleich aussehen. */
const base =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const button = {
  primary: `${base} bg-accent text-white hover:bg-accent-hover`,
  secondary: `${base} border border-line bg-card text-ink hover:bg-page`,
  danger: `${base} border border-danger/30 bg-card text-danger hover:bg-danger-soft`,
  ghost: `${base} px-2 text-muted hover:text-ink`,
};

/** Feld ohne Breitenangabe – für Auswahlfelder neben Knöpfen (`${inputBase} w-auto`). */
export const inputBase =
  "rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none";

export const input = `w-full ${inputBase}`;

export const label = "mb-1 block text-sm font-medium text-ink";
