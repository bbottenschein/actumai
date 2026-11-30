"use client";

import { useActionState } from "react";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { login } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <label htmlFor="password" className={label}>
        Passwort
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        className={input}
      />
      <FormMessage error={state.error} />
      <div className="mt-5">
        <SubmitButton pendingLabel="Prüfe …">Anmelden</SubmitButton>
      </div>
    </form>
  );
}
