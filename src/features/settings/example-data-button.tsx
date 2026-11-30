"use client";

import { FormMessage, type FormState } from "@/features/ui/form-message";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { loadExampleData } from "./actions";

/** Lädt die Beispieldaten – fragt vorher nach, wenn schon Daten vorhanden sind. */
export function ExampleDataButton({ hatDaten, variant = "secondary" }: { hatDaten: boolean; variant?: "primary" | "secondary" }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(loadExampleData, {});
  return (
    <form
      onSubmit={(e) => {
        if (hatDaten && !window.confirm("Beispieldaten laden? Alle vorhandenen Daten werden dabei ersetzt.")) {
          e.preventDefault();
          return;
        }
        onSubmit(e);
      }}
    >
      <SubmitButton pending={pending} variant={variant} pendingLabel="Lade Beispieldaten …">
        Beispieldaten laden
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
