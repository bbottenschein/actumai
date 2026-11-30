"use client";

import { useState } from "react";
import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { addContract } from "./actions";

export function ContractForm({ mandateId, nextVersion }: { mandateId: string; nextVersion: number }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(addContract, {});
  const [quelle, setQuelle] = useState<"pdf" | "text">("pdf");
  return (
    <form key={state.seq} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
      <input type="hidden" name="mandateId" value={mandateId} />
      <div>
        <label htmlFor="c-version" className={label}>
          Version
        </label>
        <input id="c-version" name="version" inputMode="numeric" defaultValue={nextVersion} className={input} />
      </div>
      <div>
        <label htmlFor="c-von" className={label}>
          Gültig von
        </label>
        <input id="c-von" name="gueltigVon" type="date" required className={input} />
      </div>
      <div>
        <label htmlFor="c-bis" className={label}>
          Gültig bis <span className="font-normal text-muted">(leer = unbefristet)</span>
        </label>
        <input id="c-bis" name="gueltigBis" type="date" className={input} />
      </div>

      <fieldset className="sm:col-span-3">
        <legend className={label}>Vertrag</legend>
        <div className="mb-3 flex gap-2" role="radiogroup">
          {(["pdf", "text"] as const).map((q) => (
            <button
              key={q}
              type="button"
              role="radio"
              aria-checked={quelle === q}
              onClick={() => setQuelle(q)}
              className={quelle === q ? button.primary : button.secondary}
            >
              {q === "pdf" ? "PDF hochladen" : "Text einfügen"}
            </button>
          ))}
        </div>
        {quelle === "pdf" ? (
          <input
            name="datei"
            type="file"
            accept="application/pdf"
            aria-label="Vertrag als PDF (höchstens 4 MB)"
            required
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-card file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink hover:file:bg-page"
          />
        ) : (
          <textarea
            name="text"
            rows={10}
            required
            aria-label="Vertragstext"
            placeholder="Vertragstext hier einfügen, mindestens die Klauseln zur Sondervergütung."
            className={input}
          />
        )}
        <p className="mt-2 text-xs text-muted">
          PDF höchstens 4 MB und mit Text (keine reinen Scans). Nur fiktive Verträge verwenden.
        </p>
      </fieldset>

      <div className="sm:col-span-3">
        <SubmitButton pending={pending} pendingLabel="Lese Vertrag …">Vertrag hinzufügen</SubmitButton>
        <FormMessage error={state.error} ok={state.ok} />
      </div>
    </form>
  );
}
