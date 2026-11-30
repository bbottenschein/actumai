"use client";

import { useState } from "react";
import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { addStaff, deleteStaff, updateStaff } from "./actions";

type Person = { id: string; name: string; rolle: string };

export function AddStaffForm() {
  const { state, pending, onSubmit } = useFormAction<FormState>(addStaff, {});
  return (
    // key: nach erfolgreichem Anlegen das Formular leeren
    <form key={state.seq} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label htmlFor="staff-name" className={label}>
          Name
        </label>
        <input id="staff-name" name="name" placeholder="z. B. M. Huber" required className={input} />
      </div>
      <div>
        <label htmlFor="staff-rolle" className={label}>
          Rolle <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="staff-rolle" name="rolle" placeholder="z. B. Objektbetreuung" className={input} />
      </div>
      <SubmitButton pending={pending} pendingLabel="Lege an …">Hinzufügen</SubmitButton>
      <div className="sm:col-span-3">
        <FormMessage error={state.error} ok={state.ok} />
      </div>
    </form>
  );
}

export function StaffRow({ person }: { person: Person }) {
  const [editing, setEditing] = useState(false);
  const { state, pending, onSubmit } = useFormAction<FormState>(async (prev, formData) => {
    const result = await updateStaff(prev, formData);
    if (result.ok) setEditing(false);
    return result;
  }, {});

  if (editing) {
    return (
      <li className="py-3">
        <form onSubmit={onSubmit} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center">
          <input type="hidden" name="id" value={person.id} />
          <input name="name" defaultValue={person.name} aria-label="Name" required className={input} />
          <input name="rolle" defaultValue={person.rolle} aria-label="Rolle" className={input} />
          <SubmitButton pending={pending}>Speichern</SubmitButton>
          <button type="button" onClick={() => setEditing(false)} className={button.ghost}>
            Abbrechen
          </button>
        </form>
        <FormMessage error={state.error} />
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-3">
      <div>
        <p className="font-medium">{person.name}</p>
        {person.rolle && <p className="text-sm text-muted">{person.rolle}</p>}
      </div>
      <div className="flex gap-1">
        <button type="button" onClick={() => setEditing(true)} className={button.ghost}>
          Bearbeiten
        </button>
        <form
          action={deleteStaff}
          onSubmit={(e) => {
            if (!confirm(`${person.name} wirklich entfernen?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={person.id} />
          <button type="submit" className={`${button.ghost} hover:text-danger`}>
            Entfernen
          </button>
        </form>
      </div>
    </li>
  );
}
