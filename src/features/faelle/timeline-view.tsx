import { Chip } from "@/features/ui/chip";
import { button } from "@/features/ui/styles";
import { formatDateTimeShort } from "@/lib/date";
import { confirmAssignment } from "./actions";
import { AssignSelect } from "./assignment-controls";
import { QUELLE_LABEL, QuelleIcon, SICHERHEIT } from "./labels";
import type { CaseDetail, TimelineItem } from "./queries";

function Zuordnung({ a }: { a: TimelineItem }) {
  const s = SICHERHEIT[a.zuordnungSicherheit];
  return (
    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
      {a.zuordnungGrund && <span>Zuordnung: {a.zuordnungGrund}</span>}
      <Chip tone={s.tone}>{s.label}</Chip>
    </p>
  );
}

export function TimelineView({ detail }: { detail: CaseDetail }) {
  const { timeline, fall, caseOptions } = detail;
  if (timeline.length === 0) {
    return (
      <p className="text-sm text-muted">
        Noch keine Aktivitäten. Erfasse E-Mails und Termine im Posteingang und lass sie zuordnen.
      </p>
    );
  }
  return (
    <ol className="relative space-y-1">
      {timeline.map(({ erste, weitere, eigen }) => (
        <li key={erste.id} className={`relative flex gap-3 border-b border-dashed border-line py-4 last:border-0 ${eigen ? "" : "opacity-60"}`}>
          <QuelleIcon quelle={erste.quelle} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">
              {formatDateTimeShort(erste.zeitpunkt)} · {QUELLE_LABEL[erste.quelle]}
              {weitere.length > 0 && ` (+ ${weitere.length} weitere)`}
            </p>
            <p className="font-medium break-words">{erste.betreff || erste.text.slice(0, 80)}</p>
            {erste.quelle === "kalender" && (
              <p className="text-sm text-muted">
                {erste.flags.durchgefuehrt ? "Termin durchgeführt" : "Termin nicht durchgeführt"}
                {erste.flags.regelbetreuung ? " · Regelbetreuung" : ""}
              </p>
            )}
            {erste.quelle === "protokoll" && erste.flags.beirat_ausserordentlich && (
              <p className="text-sm text-muted">Außerordentliche Abstimmung mit dem Beirat</p>
            )}
            {eigen ? <Zuordnung a={erste} /> : <p className="mt-1 text-sm text-muted">nicht diesem Fall zugeordnet</p>}

            {weitere.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-accent">{weitere.length} weitere anzeigen</summary>
                <ul className="mt-2 space-y-2 border-l-2 border-line pl-3">
                  {weitere.map((w) => (
                    <li key={w.id} className="text-sm">
                      <span className="text-muted">{formatDateTimeShort(w.zeitpunkt)}</span> · {w.betreff}
                      {w.zuordnungGrund && <span className="text-muted"> · {w.zuordnungGrund}</span>}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <details className="mt-1">
              <summary className="cursor-pointer text-xs text-muted hover:text-ink">Text und Zuordnung</summary>
              <div className="mt-2 rounded-lg bg-page p-3 text-sm">
                {(erste.absender || erste.empfaenger) && (
                  <p className="mb-1 text-muted">
                    {erste.absender}
                    {erste.empfaenger ? ` → ${erste.empfaenger}` : ""}
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{erste.text}</p>
                <AssignSelect
                  activityId={erste.id}
                  current={erste.caseId ?? (erste.zuordnungSicherheit === "anderer_vorgang" ? "anderer" : "offen")}
                  options={caseOptions}
                />
              </div>
            </details>

            {eigen && erste.zuordnungSicherheit === "pruefen" && (
              <form action={confirmAssignment} className="mt-2">
                <input type="hidden" name="activityId" value={erste.id} />
                <button type="submit" className={`${button.secondary} border-warn-line text-warn`}>
                  Zuordnung zu {fall.id} bestätigen
                </button>
              </form>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
