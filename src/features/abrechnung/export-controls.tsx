"use client";

import { FormMessage, type FormState } from "@/features/ui/form-message";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { reExport, runExport } from "./actions";

export function ExportButton({ anzahl }: { anzahl: number }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(runExport, {});
  return (
    <form onSubmit={onSubmit}>
      {anzahl > 0 && (
        <SubmitButton pending={pending} pendingLabel="Exportiere …">
          CSV exportieren ({anzahl} {anzahl === 1 ? "Position" : "Positionen"})
        </SubmitButton>
      )}
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}

/** Zeigt den Doppelversand-Schutz: ein zweiter Export derselben Positionen wird blockiert. */
export function ReExportButton({ exportId }: { exportId: number }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(reExport, {});
  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="exportId" value={exportId} />
      <SubmitButton pending={pending} variant="ghost" pendingLabel="Prüfe …">
        Erneut exportieren
      </SubmitButton>
      <FormMessage error={state.error} />
    </form>
  );
}
