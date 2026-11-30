"use client";

import { FormMessage, type FormState } from "@/features/ui/form-message";
import { input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { addInvoice, importErp } from "./actions";

export function ErpImportForm() {
  const { state, pending, onSubmit } = useFormAction<FormState>(importErp, {});
  return (
    <form key={state.seq} onSubmit={onSubmit}>
      <input
        name="datei"
        type="file"
        accept=".csv,text/csv"
        required
        aria-label="CSV-Datei aus dem ERP"
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-card file:px-4 file:py-2 file:text-sm file:font-semibold file:text-ink hover:file:bg-page"
      />
      <p className="mt-2 mb-3 text-xs text-muted">
        Format: <code className="break-all">mandat;rechnungsnr;datum;case_ref;rule_key;betrag;status</code> – Semikolon, Datum 14.10.2026,
        Betrag 85,00. „mandat“ ist die Objekt-Nummer.
      </p>
      <SubmitButton pending={pending} pendingLabel="Lese Datei …">
        Importieren
      </SubmitButton>
      <FormMessage error={state.error} ok={state.ok} />
    </form>
  );
}

export function InvoiceForm({ mandates }: { mandates: { objektId: string; wegName: string }[] }) {
  const { state, pending, onSubmit } = useFormAction<FormState>(addInvoice, {});
  return (
    <form key={state.seq} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="inv-weg" className={label}>
          WEG
        </label>
        <select id="inv-weg" name="objektId" required defaultValue="" className={input}>
          <option value="" disabled>
            – bitte wählen –
          </option>
          {mandates.map((m) => (
            <option key={m.objektId} value={m.objektId}>
              {m.wegName} ({m.objektId})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="inv-nr" className={label}>
          Rechnungsnummer
        </label>
        <input id="inv-nr" name="rechnungsnr" required placeholder="z. B. R-2026-0912" className={input} />
      </div>
      <div>
        <label htmlFor="inv-datum" className={label}>
          Datum
        </label>
        <input id="inv-datum" name="datum" type="date" required className={input} />
      </div>
      <div>
        <label htmlFor="inv-case" className={label}>
          Vorgang
        </label>
        <input id="inv-case" name="caseRef" required placeholder="z. B. F-2610-031" className={input} />
      </div>
      <div>
        <label htmlFor="inv-rule" className={label}>
          Klausel (§)
        </label>
        <input id="inv-rule" name="ruleKey" required placeholder="z. B. 5.4" className={input} />
      </div>
      <div>
        <label htmlFor="inv-betrag" className={label}>
          Betrag netto (€)
        </label>
        <input id="inv-betrag" name="betrag" required inputMode="decimal" placeholder="z. B. 85,00" className={input} />
      </div>
      <div>
        <label htmlFor="inv-status" className={label}>
          Status
        </label>
        <select id="inv-status" name="status" defaultValue="gestellt" className={input}>
          <option value="gestellt">gestellt</option>
          <option value="bezahlt">bezahlt</option>
        </select>
      </div>
      <div className="flex items-end">
        <SubmitButton pending={pending}>Rechnung übernehmen</SubmitButton>
      </div>
      <div className="sm:col-span-2">
        <FormMessage error={state.error} ok={state.ok} />
      </div>
    </form>
  );
}
