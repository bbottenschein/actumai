"use client";

import { useState } from "react";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { addActivity, uploadEml } from "./actions";

export function ActivityForm({ jetzt }: { jetzt: string }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(addActivity, {});
  const [quelle, setQuelle] = useState("email");
  return (
    <form key={state.seq} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="act-quelle" className={label}>
          Quelle
        </label>
        <select id="act-quelle" name="quelle" value={quelle} onChange={(e) => setQuelle(e.target.value)} className={input}>
          <option value="email">E-Mail</option>
          <option value="telefon">Telefonnotiz</option>
          <option value="kalender">Kalendertermin</option>
          <option value="protokoll">Protokoll</option>
        </select>
      </div>
      <div>
        <label htmlFor="act-zeit" className={label}>
          Datum und Uhrzeit
        </label>
        <input id="act-zeit" name="zeitpunkt" type="datetime-local" required defaultValue={jetzt} className={input} />
      </div>
      <div>
        <label htmlFor="act-von" className={label}>
          {quelle === "email" ? "Absender" : "Von / Wer"}
        </label>
        <input id="act-von" name="absender" className={input} placeholder="z. B. Bewohnerin, Versicherung, M. Huber" />
      </div>
      <div>
        <label htmlFor="act-an" className={label}>
          Empfänger <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="act-an" name="empfaenger" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="act-betreff" className={label}>
          Betreff
        </label>
        <input id="act-betreff" name="betreff" className={input} placeholder="z. B. Wasser im Keller" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="act-text" className={label}>
          Text
        </label>
        <textarea id="act-text" name="text" rows={4} className={input} />
      </div>
      {quelle === "kalender" && (
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2 sm:col-span-2">
          <legend className="sr-only">Merkmale des Termins</legend>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="durchgefuehrt" defaultChecked className="h-4 w-4 accent-accent" /> Termin durchgeführt
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="regelbetreuung" className="h-4 w-4 accent-accent" /> Regelbetreuung (z. B. jährliche Begehung)
          </label>
        </fieldset>
      )}
      {quelle === "protokoll" && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="beiratAusserordentlich" className="h-4 w-4 accent-accent" /> Außerordentliche
          Abstimmung mit dem Beirat
        </label>
      )}
      <div className="sm:col-span-2">
        <SubmitButton pending={pending}>In den Posteingang</SubmitButton>
        <FormMessage error={state.error} ok={state.ok} />
      </div>
    </form>
  );
}

export function EmlUpload() {
  const { state, pending, onSubmit } = useFormAction<FormState>(uploadEml, {});
  return (
    <form key={state.seq} onSubmit={onSubmit}>
      <input
        name="dateien"
        type="file"
        accept=".eml,message/rfc822"
        multiple
        required
        aria-label=".eml-Dateien wählen"
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-card file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink hover:file:bg-page"
      />
      <p className="mt-2 mb-3 text-xs text-muted">
        In Outlook oder Gmail eine Mail „als Datei speichern“ (.eml). Höchstens 30 Dateien, je 2 MB. Nur fiktive Mails.
      </p>
      <SubmitButton pending={pending} variant="secondary" pendingLabel="Lese E-Mails …">
        Hochladen
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}
