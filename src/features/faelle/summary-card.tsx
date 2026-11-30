"use client";

import { Card } from "@/features/ui/card";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { generateSummary } from "./actions";

export function SummaryCard({ caseId, text }: { caseId: string; text: string | null }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(generateSummary, {});
  return (
    <Card title="Zusammenfassung" aside="KI">
      {text ? <p className="text-[15px] leading-relaxed">{text}</p> : <p className="text-sm text-muted">Noch keine Zusammenfassung.</p>}
      <form onSubmit={onSubmit} className="mt-4">
        <input type="hidden" name="caseId" value={caseId} />
        <SubmitButton pending={pending} variant="secondary" pendingLabel="KI fasst zusammen …">
          {text ? "Neu zusammenfassen" : "Zusammenfassen"}
        </SubmitButton>
        <FormMessage error={state.error} ok={state.ok} />
      </form>
    </Card>
  );
}
