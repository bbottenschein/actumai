"use client";

import { useState } from "react";
import { Chip, type ChipTone } from "@/features/ui/chip";
import { useFormAction } from "@/features/ui/use-form-action";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, inputBase } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { formatCent } from "@/lib/format";
import { confirmRule, deleteRule } from "./actions";
import { BASIS_LABEL, KATEGORIE_LABEL, STATUS_LABEL, TYP_LABEL } from "./labels";
import type { RuleRow } from "./queries";
import { RuleForm } from "./rule-form";

const TONE: Record<RuleRow["status"], ChipTone> = { bestaetigt: "ok", vorgeschlagen: "warn", gesperrt: "danger" };

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

export function RuleCard({ rule, staff }: { rule: RuleRow; staff: string[] }) {
  const [editing, setEditing] = useState(false);
  const { state, pending: confirmPending, onSubmit: confirmSubmit } = useFormAction<FormState>(confirmRule, {});

  if (editing) {
    return (
      <article className="rounded-xl border border-accent bg-card p-5 shadow-sm">
        <h3 className="mb-4 font-semibold">§ {rule.ruleKey} bearbeiten</h3>
        <RuleForm contractId={rule.contractId} rule={rule} onDone={() => setEditing(false)} />
      </article>
    );
  }

  return (
    <article id={`regel-${rule.ruleKey}`} className="rounded-xl border border-line bg-card p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="font-semibold">
          {rule.bezeichnung} <span className="font-normal text-muted">§ {rule.ruleKey}</span>
        </h3>
        <Chip tone={TONE[rule.status]}>{STATUS_LABEL[rule.status]}</Chip>
      </div>

      {rule.status === "gesperrt" ? (
        <p className="text-sm text-muted">{rule.sperrgrund ?? "Keine klare Vergütungsregel."} Wird nie automatisch berechnet.</p>
      ) : (
        <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 text-sm">
          {rule.typ && <Row k="Typ" v={TYP_LABEL[rule.typ]} />}
          {rule.kategorie && <Row k="Kategorie" v={KATEGORIE_LABEL[rule.kategorie]} />}
          {rule.typ === "zeit" && (
            <>
              <Row k="Auslöser" v={`Aufwand je Fall > ${rule.triggerMin ?? 0} Min.`} />
              <Row k="Basis" v={rule.basis ? BASIS_LABEL[rule.basis] : <span className="text-warn">offen</span>} />
              <Row k="Satz" v={rule.satzCent ? `${formatCent(rule.satzCent)} netto / h` : <span className="text-warn">fehlt</span>} />
            </>
          )}
          {rule.typ === "pauschale" && (
            <Row k="Betrag" v={rule.betragCent ? `${formatCent(rule.betragCent)} netto` : <span className="text-warn">fehlt</span>} />
          )}
          {rule.bedingungText && <Row k="Bedingung" v={rule.bedingungText} />}
        </dl>
      )}

      <p className="mt-3 text-xs text-muted">
        {rule.herkunft === "ki" ? "Vorschlag der KI" : rule.version > 1 ? "Von Hand geändert" : "Von Hand angelegt"}
        {rule.version > 1 && ` · Version ${rule.version}`}
        {rule.status === "bestaetigt" && rule.bestaetigtVon && ` · bestätigt von ${rule.bestaetigtVon}`}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {rule.status === "vorgeschlagen" &&
          (staff.length > 0 ? (
            <form onSubmit={confirmSubmit} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="ruleId" value={rule.id} />
              <select name="person" aria-label="Wer bestätigt?" defaultValue={staff[0]} className={`${inputBase} w-auto`}>
                {staff.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <SubmitButton pending={confirmPending} pendingLabel="Bestätige …">Bestätigen</SubmitButton>
            </form>
          ) : (
            <p className="text-sm text-warn">Zum Bestätigen zuerst unter Einstellungen Mitarbeitende anlegen.</p>
          ))}
        <button type="button" onClick={() => setEditing(true)} className={button.secondary}>
          Bearbeiten
        </button>
        <form
          action={deleteRule}
          onSubmit={(e) => {
            if (!window.confirm(`Regel § ${rule.ruleKey} löschen?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="ruleId" value={rule.id} />
          <button type="submit" className={`${button.ghost} hover:text-danger`}>
            Löschen
          </button>
        </form>
      </div>
      <FormMessage error={state.error} />
    </article>
  );
}
