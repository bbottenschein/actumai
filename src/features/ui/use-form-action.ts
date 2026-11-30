"use client";

import { startTransition, useActionState } from "react";

/**
 * Wie useActionState, aber ohne das automatische Zurücksetzen des Formulars durch React 19:
 * Bei einem Fehler bleiben alle Eingaben stehen. Nach jedem Erfolg zählt `state.seq` hoch –
 * Formulare, die danach leer sein sollen, bekommen `key={state.seq}` und werden neu aufgebaut.
 */
export function useFormAction<S extends { ok?: string; seq?: number }>(
  action: (prev: Awaited<S>, formData: FormData) => Promise<S>,
  initial: Awaited<S>,
) {
  const [state, dispatch, pending] = useActionState<S, FormData>(async (prev, formData) => {
    const result = await action(prev, formData);
    return result.ok ? { ...result, seq: ((prev as S).seq ?? 0) + 1 } : { ...result, seq: (prev as S).seq };
  }, initial);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(e.currentTarget, submitter instanceof HTMLButtonElement ? submitter : undefined);
    startTransition(() => dispatch(formData));
  };
  return { state, pending, onSubmit };
}
