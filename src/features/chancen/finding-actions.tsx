"use client";

import Link from "next/link";
import { useState } from "react";
import { FormMessage, type FormState } from "@/features/ui/form-message";
import { button, input, inputBase, label } from "@/features/ui/styles";
import { SubmitButton } from "@/features/ui/submit-button";
import { useFormAction } from "@/features/ui/use-form-action";
import { rejectFinding, releaseFinding } from "./actions";

/** Entwurf 04, oben rechts: Freigeben · Korrigieren · Verwerfen. */
export function FindingActions({
  findingId,
  caseId,
  staff,
  vorschlag,
  freigabeMoeglich,
  sperrgrund,
}: {
  findingId: string;
  caseId: string;
  staff: string[];
  vorschlag: string;
  freigabeMoeglich: boolean;
  sperrgrund: string | null;
}) {
  const release = useFormAction<FormState>(releaseFinding, {});
  const reject = useFormAction<FormState>(rejectFinding, {});
  const [verwerfen, setVerwerfen] = useState(false);

  if (staff.length === 0) {
    return <p className="text-sm text-warn">Zum Freigeben zuerst unter Einstellungen Mitarbeitende anlegen.</p>;
  }

  return (
    <div className="w-full space-y-3 sm:w-auto">
      <form onSubmit={release.onSubmit} className="flex flex-wrap items-center gap-2 sm:justify-end">
        <input type="hidden" name="findingId" value={findingId} />
        <select name="person" aria-label="Wer gibt frei?" defaultValue={vorschlag} className={`${inputBase} w-auto`}>
          {staff.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        {freigabeMoeglich ? (
          <SubmitButton pending={release.pending} pendingLabel="Prüfe und gebe frei …">
            Freigeben
          </SubmitButton>
        ) : (
          <button type="button" disabled title={sperrgrund ?? undefined} className={button.primary}>
            Freigeben
          </button>
        )}
        <Link href={`/faelle/${caseId}#zeit`} className={button.secondary}>
          Korrigieren
        </Link>
        <button type="button" onClick={() => setVerwerfen((v) => !v)} aria-expanded={verwerfen} className={button.secondary}>
          Verwerfen
        </button>
      </form>
      {!freigabeMoeglich && sperrgrund && <p className="text-sm text-warn sm:text-right">{sperrgrund}</p>}
      <FormMessage error={release.state.error} ok={release.state.ok} />

      {verwerfen && (
        <form onSubmit={reject.onSubmit} className="rounded-xl border border-line bg-card p-4 shadow-sm">
          <input type="hidden" name="findingId" value={findingId} />
          <label htmlFor="verwurf-person" className={label}>
            Wer verwirft?
          </label>
          <select id="verwurf-person" name="person" defaultValue={vorschlag} className={`${input} mb-3`}>
            {staff.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <label htmlFor="verwurf-grund" className={label}>
            Warum wird diese Chance verworfen?
          </label>
          <input id="verwurf-grund" name="grund" required minLength={3} placeholder="z. B. mit dem Beirat als Kulanz vereinbart" className={input} />
          <div className="mt-3">
            <SubmitButton pending={reject.pending} variant="danger">
              Endgültig verwerfen
            </SubmitButton>
          </div>
          <FormMessage error={reject.state.error} ok={reject.state.ok} />
        </form>
      )}
    </div>
  );
}
