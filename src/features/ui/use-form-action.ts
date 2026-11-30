"use client";

import { startTransition, useActionState } from "react";

/**
 * Wie useActionState, aber ohne das automatische Zurücksetzen des Formulars durch React 19:
 * Bei einem Fehler bleiben alle Eingaben stehen. Formulare, die nach Erfolg leer sein sollen,
 * bekommen `key={state.ok}` und werden dadurch neu aufgebaut.
 */
export function useFormAction<S>(action: (prev: Awaited<S>, formData: FormData) => Promise<S>, initial: Awaited<S>) {
  const [state, dispatch, pending] = useActionState<S, FormData>(action, initial);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(e.currentTarget, submitter instanceof HTMLButtonElement ? submitter : undefined);
    startTransition(() => dispatch(formData));
  };
  return { state, pending, onSubmit };
}
