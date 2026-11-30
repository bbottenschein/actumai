import type { Metadata } from "next";
import { ActivityForm, EmlUpload } from "@/features/faelle/activity-form";
import { deleteActivity } from "@/features/faelle/actions";
import { AssignInboxButton, AssignSelect, CreateFromSuggestion } from "@/features/faelle/assignment-controls";
import { QUELLE_LABEL, QuelleIcon } from "@/features/faelle/labels";
import { getInbox } from "@/features/faelle/queries";
import { Card } from "@/features/ui/card";
import { ConfirmSubmit } from "@/features/ui/confirm-submit";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { dateToBerlinLocal, formatDateTimeShort } from "@/lib/date";

// Die KI-Zuordnung kann bei vielen Aktivitäten dauern.
export const maxDuration = 120;

export const metadata: Metadata = { title: "Posteingang" };

export default async function PosteingangPage() {
  const { offen, mandates, caseOptions } = await getInbox();
  const wegName = new Map(mandates.map((m) => [m.id, m.wegName]));
  const options = caseOptions.map((c) => ({ ...c, wegName: wegName.get(c.mandateId) }));

  return (
    <>
      <PageHeader
        title="Posteingang"
        crumbs={[{ label: "Fälle", href: "/faelle" }, { label: "Posteingang" }]}
        meta={`${offen.length} ${offen.length === 1 ? "Aktivität" : "Aktivitäten"} ohne Vorgang`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title="Noch nicht zugeordnet">
          {mandates.length > 0 && (
            <div className="mb-4">
              <AssignInboxButton anzahl={offen.length} />
            </div>
          )}
          {offen.length === 0 ? (
            <p className="text-sm text-muted">
              Alles zugeordnet. Neue E-Mails, Telefonnotizen, Termine und Protokolle landen zuerst hier.
            </p>
          ) : (
            <ul className="divide-y divide-dashed divide-line">
              {offen.map((a) => (
                <li key={a.id} className="flex gap-3 py-4">
                  <QuelleIcon quelle={a.quelle} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-muted">
                      {formatDateTimeShort(a.zeitpunkt)} · {QUELLE_LABEL[a.quelle]}
                      {a.absender && ` · ${a.absender}`}
                    </p>
                    <p className="font-medium break-words">{a.betreff || "(ohne Betreff)"}</p>
                    {a.text && <p className="mt-1 line-clamp-2 text-sm text-muted break-words">{a.text}</p>}
                    {a.zuordnungGrund && (
                      <p className="mt-1 text-sm">
                        <span className="text-muted">KI: </span>
                        {a.zuordnungGrund}
                        {a.wegName && <span className="text-muted"> · WEG {a.wegName}</span>}
                      </p>
                    )}
                    {a.vorschlagNeuerVorgang && (
                      <CreateFromSuggestion activityId={a.id} titel={a.vorschlagNeuerVorgang.titel} />
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {options.length > 0 && <AssignSelect activityId={a.id} current="offen" options={options} />}
                      <ConfirmSubmit
                        action={deleteActivity}
                        fields={{ activityId: a.id }}
                        question="Diese Aktivität löschen?"
                        className={`${button.ghost} mt-2 text-xs hover:text-danger`}
                      >
                        Löschen
                      </ConfirmSubmit>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Aktivität erfassen">
            <ActivityForm jetzt={dateToBerlinLocal(new Date())} />
          </Card>
          <Card title="E-Mails hochladen">
            <EmlUpload />
          </Card>
        </div>
      </div>
    </>
  );
}
