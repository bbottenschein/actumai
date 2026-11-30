"use client";

import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { SubmitButton } from "@/features/ui/submit-button";
import { suggestRulesAction } from "./actions";

export function SuggestForm({ contractId, hasRules }: { contractId: string; hasRules: boolean }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(suggestRulesAction, {});
  return (
    <form onSubmit={onSubmit}>
      <input type="hidden" name="contractId" value={contractId} />
      <SubmitButton pending={pending} variant={hasRules ? "secondary" : "primary"} pendingLabel="KI liest den Vertrag …">
        {hasRules ? "Regeln erneut vorschlagen" : "Regeln vorschlagen"}
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
