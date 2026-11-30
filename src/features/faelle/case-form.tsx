"use client";

import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { KATEGORIE_LABEL, KATEGORIEN } from "@/features/vertraege/labels";
import { createCase } from "./actions";

export function CaseForm({
  mandates,
  staff,
  heute,
}: {
  mandates: { id: string; wegName: string; objektId: string }[];
  staff: { id: string; name: string }[];
  heute: string;
}) {
  const { state, pending, onSubmit } = useFormAction<FormState>(createCase, {});
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="case-mandat" className={label}>
          WEG
        </label>
        <select id="case-mandat" name="mandateId" required className={input} defaultValue="">
          <option value="" disabled>
            – bitte wählen –
          </option>
          {mandates.map((m) => (
            <option key={m.id} value={m.id}>
              {m.wegName} ({m.objektId})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="case-kat" className={label}>
          Kategorie
        </label>
        <select id="case-kat" name="kategorie" required className={input} defaultValue="">
          <option value="" disabled>
            – bitte wählen –
          </option>
          {KATEGORIEN.map((k) => (
            <option key={k} value={k}>
              {KATEGORIE_LABEL[k]}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="case-titel" className={label}>
          Titel
        </label>
        <input id="case-titel" name="titel" required placeholder="z. B. Leitungswasserschaden Keller" className={input} />
      </div>
      <div>
        <label htmlFor="case-datum" className={label}>
          Eröffnet am
        </label>
        <input id="case-datum" name="eroeffnetAm" type="date" required defaultValue={heute} className={input} />
      </div>
      <div>
        <label htmlFor="case-verantwortlich" className={label}>
          Verantwortlich
        </label>
        <select id="case-verantwortlich" name="verantwortlich" className={input} defaultValue="">
          <option value="">– niemand ausgewählt –</option>
          {staff.map((p) => (
            <option key={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="case-kw" className={label}>
          Stichwörter <span className="font-normal text-muted">(hilft der Zuordnung)</span>
        </label>
        <input id="case-kw" name="schluesselwoerter" placeholder="z. B. Wasserschaden, Keller, Leitung" className={input} />
      </div>
      <div>
        <label htmlFor="case-nr" className={label}>
          Schadennummern / Aktenzeichen
        </label>
        <input id="case-nr" name="schadennummern" placeholder="z. B. LW-2026-118833" className={input} />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending}>Vorgang anlegen</SubmitButton>
        <FormMessage error={state.error} />
      </div>
    </form>
  );
}
