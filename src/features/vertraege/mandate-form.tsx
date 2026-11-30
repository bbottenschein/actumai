"use client";

import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { centToInput } from "@/lib/money-input";
import { createMandate, updateMandate } from "./actions";

type Person = { id: string; name: string };
type Mandat = {
  id: string;
  wegName: string;
  objektId: string;
  adresse: string;
  aliase: string[];
  einheiten: number;
  grundhonorarCent: number;
  verantwortlich: string | null;
};

export function MandateForm({ staff, mandat }: { staff: Person[]; mandat?: Mandat }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(mandat ? updateMandate : createMandate, {});
  const f = (name: string) => `mandat-${name}`;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      {mandat && <input type="hidden" name="id" value={mandat.id} />}
      <div>
        <label htmlFor={f("weg")} className={label}>
          WEG-Name
        </label>
        <input id={f("weg")} name="wegName" defaultValue={mandat?.wegName} placeholder="z. B. Sonnenhof 12" required className={input} />
      </div>
      <div>
        <label htmlFor={f("objekt")} className={label}>
          Objekt-Nummer (aus dem ERP)
        </label>
        <input id={f("objekt")} name="objektId" defaultValue={mandat?.objektId} placeholder="z. B. 1048" required className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={f("adresse")} className={label}>
          Adresse
        </label>
        <input id={f("adresse")} name="adresse" defaultValue={mandat?.adresse} placeholder="Straße, PLZ Ort" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={f("aliase")} className={label}>
          Andere Schreibweisen <span className="font-normal text-muted">(mit Komma getrennt – hilft der KI beim Zuordnen)</span>
        </label>
        <input
          id={f("aliase")}
          name="aliase"
          defaultValue={mandat?.aliase.join(", ")}
          placeholder="z. B. WEG Sonnenhof, Haus 12"
          className={input}
        />
      </div>
      <div>
        <label htmlFor={f("einheiten")} className={label}>
          Einheiten
        </label>
        <input id={f("einheiten")} name="einheiten" inputMode="numeric" defaultValue={mandat?.einheiten ?? ""} className={input} />
      </div>
      <div>
        <label htmlFor={f("honorar")} className={label}>
          Grundhonorar <span className="font-normal text-muted">(€ je Einheit und Monat)</span>
        </label>
        <input
          id={f("honorar")}
          name="grundhonorar"
          inputMode="decimal"
          defaultValue={mandat ? centToInput(mandat.grundhonorarCent) : ""}
          placeholder="z. B. 29,00"
          className={input}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={f("verantwortlich")} className={label}>
          Verantwortlich
        </label>
        <select id={f("verantwortlich")} name="verantwortlich" defaultValue={mandat?.verantwortlich ?? ""} className={input}>
          <option value="">– niemand ausgewählt –</option>
          {staff.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <SubmitButton pending={pending}>{mandat ? "Speichern" : "Mandat anlegen"}</SubmitButton>
        <FormMessage error={state.error} ok={state.ok} />
      </div>
    </form>
  );
}
