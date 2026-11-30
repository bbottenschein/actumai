"use client";

import { useState } from "react";
import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, input, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import type { RuleRow } from "./queries";
import { centToInput } from "@/lib/money-input";
import { saveRule } from "./actions";
import { KATEGORIE_LABEL, KATEGORIEN } from "./labels";

/** Regel anlegen (ohne `rule`) oder bearbeiten. */
export function RuleForm({
  contractId,
  rule,
  onDone,
}: {
  contractId: string;
  rule?: RuleRow;
  onDone?: () => void;
}) {
  const [typ, setTyp] = useState<string>(rule?.typ ?? "pauschale");
  const { state, pending, onSubmit } = useFormAction<FormState>(async (prev, fd) => {
    const result = await saveRule(prev, fd);
    if (result.ok) onDone?.();
    return result;
  }, {});
  const id = (n: string) => `rule-${rule?.id ?? "neu"}-${n}`;

  return (
    <form key={rule ? undefined : state.seq} onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="contractId" value={contractId} />
      {rule && <input type="hidden" name="ruleId" value={rule.id} />}
      <div>
        <label htmlFor={id("key")} className={label}>
          Klausel (§)
        </label>
        <input id={id("key")} name="ruleKey" defaultValue={rule?.ruleKey} placeholder="z. B. 5.4" required className={input} />
      </div>
      <div>
        <label htmlFor={id("bez")} className={label}>
          Bezeichnung
        </label>
        <input id={id("bez")} name="bezeichnung" defaultValue={rule?.bezeichnung} placeholder="z. B. Ortstermin" required className={input} />
      </div>
      <div>
        <label htmlFor={id("typ")} className={label}>
          Typ
        </label>
        <select id={id("typ")} name="typ" value={typ} onChange={(e) => setTyp(e.target.value)} className={input}>
          <option value="pauschale">Pauschale (fester Betrag)</option>
          <option value="zeit">Zeit (Stundensatz)</option>
          <option value="">– noch offen –</option>
        </select>
      </div>
      <div>
        <label htmlFor={id("kat")} className={label}>
          Kategorie
        </label>
        <select id={id("kat")} name="kategorie" defaultValue={rule?.kategorie ?? ""} className={input}>
          <option value="">– bitte wählen –</option>
          {KATEGORIEN.map((k) => (
            <option key={k} value={k}>
              {KATEGORIE_LABEL[k]}
            </option>
          ))}
        </select>
      </div>

      {typ === "zeit" && (
        <>
          <div>
            <label htmlFor={id("trigger")} className={label}>
              Schwelle (Minuten je Fall)
            </label>
            <input id={id("trigger")} name="triggerMin" inputMode="numeric" defaultValue={rule?.triggerMin ?? ""} placeholder="z. B. 60" className={input} />
          </div>
          <div>
            <label htmlFor={id("basis")} className={label}>
              Vergütet wird
            </label>
            <select id={id("basis")} name="basis" defaultValue={rule?.basis ?? "gesamt"} className={input}>
              <option value="gesamt">der gesamte Aufwand</option>
              <option value="ueberschreitung">nur die Zeit über der Schwelle</option>
            </select>
          </div>
          <div>
            <label htmlFor={id("satz")} className={label}>
              Stundensatz netto (€)
            </label>
            <input id={id("satz")} name="satz" inputMode="decimal" defaultValue={centToInput(rule?.satzCent)} placeholder="z. B. 78,00" className={input} />
          </div>
        </>
      )}
      {typ === "pauschale" && (
        <div>
          <label htmlFor={id("betrag")} className={label}>
            Betrag netto (€)
          </label>
          <input id={id("betrag")} name="betrag" inputMode="decimal" defaultValue={centToInput(rule?.betragCent)} placeholder="z. B. 85,00" className={input} />
        </div>
      )}

      <div className="sm:col-span-2">
        <label htmlFor={id("bed")} className={label}>
          Bedingung
        </label>
        <input id={id("bed")} name="bedingungText" defaultValue={rule?.bedingungText} placeholder="z. B. Termin außerhalb der Regelbetreuung, durchgeführt" className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={id("zitat")} className={label}>
          Klauseltext <span className="font-normal text-muted">(wörtlich aus dem Vertrag)</span>
        </label>
        <textarea id={id("zitat")} name="quelleKlauselText" rows={2} defaultValue={rule?.quelleKlauselText} className={input} />
      </div>
      <div>
        <label htmlFor={id("seite")} className={label}>
          Seite
        </label>
        <input id={id("seite")} name="quelleSeite" inputMode="numeric" defaultValue={rule?.quelleSeite ?? ""} className={input} />
      </div>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
        <SubmitButton pending={pending}>{rule ? "Speichern" : "Regel anlegen"}</SubmitButton>
        {onDone && (
          <button type="button" onClick={onDone} className={button.ghost}>
            Abbrechen
          </button>
        )}
      </div>
      <div className="sm:col-span-2">
        <FormMessage error={state.error} ok={rule ? undefined : state.ok} />
      </div>
    </form>
  );
}
