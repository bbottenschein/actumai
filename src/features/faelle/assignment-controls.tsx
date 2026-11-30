"use client";

import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, inputBase } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { assignInbox, createCaseFromSuggestion, setAssignment } from "./actions";

type Option = { id: string; titel: string; wegName?: string };

/** Zuordnung von Hand ändern: Vorgang, anderer Vorgang oder zurück in den Posteingang. */
export function AssignSelect({
  activityId,
  current,
  options,
}: {
  activityId: string;
  current: string;
  options: Option[];
}) {
  const { state, pending, onSubmit } = useFormAction<FormState>(setAssignment, {});
  return (
    <form onSubmit={onSubmit} className="mt-2 flex flex-wrap items-center gap-2">
      <input type="hidden" name="activityId" value={activityId} />
      <select name="ziel" defaultValue={current} aria-label="Zuordnung ändern" className={`${inputBase} w-auto max-w-full py-1.5 text-xs`}>
        <optgroup label="Vorgang">
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.id} · {o.wegName ? `${o.wegName} · ` : ""}
              {o.titel}
            </option>
          ))}
        </optgroup>
        <option value="anderer">anderer Vorgang</option>
        <option value="offen">zurück in den Posteingang</option>
      </select>
      <button type="submit" disabled={pending} className={`${button.secondary} px-3 py-1.5 text-xs`}>
        {pending ? "…" : "Zuordnen"}
      </button>
      {state.error && <span className="text-xs text-danger">{state.error}</span>}
    </form>
  );
}

export function AssignInboxButton({ anzahl }: { anzahl: number }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(assignInbox, {});
  // Bleibt auch bei leerem Posteingang stehen, damit das Ergebnis sichtbar bleibt.
  return (
    <form onSubmit={onSubmit}>
      {anzahl > 0 && (
        <SubmitButton pending={pending} pendingLabel="KI ordnet zu …">
          Posteingang zuordnen ({anzahl})
        </SubmitButton>
      )}
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}

export function CreateFromSuggestion({ activityId, titel }: { activityId: string; titel: string }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(createCaseFromSuggestion, {});
  return (
    <form onSubmit={onSubmit} className="mt-2">
      <input type="hidden" name="activityId" value={activityId} />
      <SubmitButton pending={pending} variant="secondary" pendingLabel="Lege an …">
        Vorgang „{titel}“ anlegen
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
