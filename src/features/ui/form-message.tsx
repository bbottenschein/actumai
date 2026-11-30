/** Rückmeldung eines Formulars (Fehler oder Erfolg), für Screenreader angekündigt. */
export function FormMessage({ error, ok }: { error?: string; ok?: string }) {
  if (!error && !ok) return null;
  return (
    <p
      aria-live="polite"
      className={`mt-3 rounded-lg px-3 py-2 text-sm ${error ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"}`}
    >
      {error ?? ok}
    </p>
  );
}

export type FormState = { error?: string; ok?: string; seq?: number };
