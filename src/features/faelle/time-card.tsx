"use client";

import { useState } from "react";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { saveTime } from "./actions";

const SCHNELL = ["0,5", "1", "2"];

/** Entwurf 02 (orange Karte): Zeit eintragen. Die Software schätzt nie Zeit. */
export function TimeCard({
  caseId,
  regelText,
  staff,
  vorschlagPerson,
  datum,
  vorhanden,
}: {
  caseId: string;
  regelText: string;
  staff: string[];
  vorschlagPerson: string;
  datum: string;
  vorhanden: Record<string, { stunden: string; datum: string; notiz: string }>;
}) {
  const [person, setPerson] = useState(vorschlagPerson);
  const eintrag = vorhanden[person];
  const [stunden, setStunden] = useState(eintrag?.stunden ?? "");
  const { state, pending, onSubmit } = useFormAction<FormState>(saveTime, {});

  return (
    <section id="zeit" className="scroll-mt-6 rounded-xl border-2 border-warn-line bg-warn-soft p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-warn">Zeit für diesen Fall eintragen</h2>
      <p className="mt-2 text-sm">{regelText}</p>
      {staff.length === 0 ? (
        <p className="mt-3 text-sm text-warn">Zuerst unter Einstellungen Mitarbeitende anlegen.</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          <input type="hidden" name="caseId" value={caseId} />
          <div className="flex flex-wrap gap-2">
            {SCHNELL.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStunden(s)}
                aria-pressed={stunden === s}
                className={`${stunden === s ? button.primary : button.secondary} min-w-16`}
              >
                {s} h
              </button>
            ))}
            <label className="sr-only" htmlFor="zeit-stunden">
              Stunden
            </label>
            <div className="w-28">
              <input
                id="zeit-stunden"
                name="stunden"
                value={stunden}
                onChange={(e) => setStunden(e.target.value)}
                inputMode="decimal"
                placeholder="z. B. 3,8"
                required
                className={`${input} bg-card`}
              />
            </div>
            <span className="self-center text-sm text-muted">Stunden</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="zeit-person" className={label}>
                Wer
              </label>
              <select
                id="zeit-person"
                name="person"
                value={person}
                onChange={(e) => {
                  setPerson(e.target.value);
                  setStunden(vorhanden[e.target.value]?.stunden ?? "");
                }}
                className={`${input} bg-card`}
              >
                {staff.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="zeit-datum" className={label}>
                Erfasst am
              </label>
              <input
                key={person}
                id="zeit-datum"
                name="erfasstAm"
                type="date"
                defaultValue={eintrag?.datum ?? datum}
                required
                className={`${input} bg-card`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="zeit-notiz" className={label}>
              Notiz <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              key={person}
              id="zeit-notiz"
              name="notiz"
              defaultValue={eintrag?.notiz ?? ""}
              placeholder="z. B. Koordination, Versicherung, Angebote"
              className={`${input} bg-card`}
            />
          </div>
          <SubmitButton pending={pending}>Speichern</SubmitButton>
          <p className="text-xs text-muted">
            Die Software schätzt keine Zeit aus der Anzahl der Mails. 0 entfernt den Eintrag.
          </p>
          <FormMessage error={state.error} ok={state.ok} />
        </form>
      )}
    </section>
  );
}
