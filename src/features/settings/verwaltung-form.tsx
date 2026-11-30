"use client";

import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { saveVerwaltung } from "./actions";

export function VerwaltungForm({ name }: { name: string }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(saveVerwaltung, {});
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor="verwaltung-name" className={label}>
          Name der Verwaltung
        </label>
        <input
          id="verwaltung-name"
          name="name"
          defaultValue={name}
          placeholder="z. B. DonauHaus Verwaltung GmbH"
          required
          className={input}
        />
      </div>
      <SubmitButton pending={pending}>Speichern</SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
