"use client";

import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { resetAll } from "./actions";
import { RESET_WORD } from "./validation";

export function ResetForm() {
  const { state, pending, onSubmit } = useFormAction<FormState>(resetAll, {});
  return (
    <form key={state.seq} onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor="reset-confirm" className={label}>
          Zum Bestätigen „{RESET_WORD}“ eintippen
        </label>
        <input id="reset-confirm" name="confirm" autoComplete="off" className={input} />
      </div>
      <SubmitButton pending={pending} variant="danger" pendingLabel="Lösche …">
        Alles löschen
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
