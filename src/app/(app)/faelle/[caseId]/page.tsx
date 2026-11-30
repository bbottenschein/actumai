import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCase } from "@/features/faelle/actions";
import { getCaseDetail } from "@/features/faelle/queries";
import { SummaryCard } from "@/features/faelle/summary-card";
import { TimeCard } from "@/features/faelle/time-card";
import { TimelineView } from "@/features/faelle/timeline-view";
import { Card } from "@/features/ui/card";
import { Chip } from "@/features/ui/chip";
import { ConfirmSubmit } from "@/features/ui/confirm-submit";
import { FindingStatusChip } from "@/features/ui/finding-status";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { BASIS_LABEL, KATEGORIE_LABEL } from "@/features/vertraege/labels";
import { formatDate } from "@/lib/date";
import { formatCent, formatStunden, formatTagMonat } from "@/lib/format";

export const maxDuration = 60;

export async function generateMetadata({ params }: PageProps<"/faelle/[caseId]">): Promise<Metadata> {
  return { title: (await params).caseId };
}

export default async function FallPage({ params }: PageProps<"/faelle/[caseId]">) {
  const { caseId } = await params;
  if (!/^[\w-]{3,40}$/.test(caseId)) notFound();
  const detail = await getCaseDetail(caseId);
  if (!detail) notFound();
  const { fall, mandat, zeitRegel, zeiten, staff, funde, regeln, zeitGesperrtDurchExport, erpTreffer, timeline } = detail;

  const quellen = timeline.filter((e) => e.eigen).reduce((n, e) => n + 1 + e.weitere.length, 0);
  const staffNames = staff.map((s) => s.name);
  const letzterTag = timeline.filter((e) => e.eigen).flatMap((e) => [e.erste, ...e.weitere]).map((a) => a.datum).sort().pop();
  const offenerFund = funde.find((f) => ["neu", "in_pruefung", "wartet"].includes(f.status));

  const regelText = zeitRegel
    ? `Laut Vertrag (§ ${zeitRegel.ruleKey}) wird ${KATEGORIE_LABEL[zeitRegel.kategorie!]} ab ${zeitRegel.triggerMin ?? 0} Min. vergütet (${
        zeitRegel.basis ? BASIS_LABEL[zeitRegel.basis] : "Basis offen"
      }, ${formatCent(zeitRegel.satzCent ?? 0)} / h). Wie viel Zeit hast du für Koordination, Versicherung und Angebote gebraucht? Ortstermin und Beirat nicht mitzählen.`
    : "";

  return (
    <>
      <PageHeader
        title={fall.titel}
        crumbs={[{ label: "Fälle", href: "/faelle" }, { label: `WEG ${mandat.wegName}`, href: `/vertraege/${mandat.id}` }]}
        meta={`Fall ${fall.id} · offen seit ${formatTagMonat(fall.eroeffnetAm)}${fall.verantwortlich ? ` · ${fall.verantwortlich}` : ""}`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title="Aktivitäten" aside={`${KATEGORIE_LABEL[fall.kategorie]} · ${quellen} ${quellen === 1 ? "Quelle" : "Quellen"}`}>
          <TimelineView detail={detail} />
        </Card>

        <div className="space-y-6">
          <SummaryCard caseId={fall.id} text={fall.zusammenfassung} />

          {zeitRegel && !zeitGesperrtDurchExport && (
            <TimeCard
              caseId={fall.id}
              regelText={regelText}
              staff={staffNames}
              vorschlagPerson={staffNames.includes(fall.verantwortlich) ? fall.verantwortlich : (staffNames[0] ?? "")}
              datum={letzterTag ?? fall.eroeffnetAm}
              vorhanden={Object.fromEntries(
                zeiten.map((z) => [z.person, { stunden: formatStunden(z.minuten).replace(" h", ""), datum: z.erfasstAm, notiz: z.notiz }]),
              )}
            />
          )}
          {zeitRegel && zeitGesperrtDurchExport && (
            <p className="rounded-xl border border-line bg-card p-5 text-sm text-muted">
              Die Zeit ist bereits mit Export #{zeitGesperrtDurchExport} abgerechnet und kann nicht mehr geändert werden.
            </p>
          )}

          <Card title="Status">
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-sm">
              <dt>Regeln geprüft</dt>
              <dd className="font-semibold">
                {regeln.bestaetigt} von {regeln.gesamt}
              </dd>
              <dt>Zeitnachweis</dt>
              <dd className="flex flex-wrap gap-2">
                {!zeitRegel ? (
                  <Chip tone="neutral">nicht nötig</Chip>
                ) : zeiten.length === 0 ? (
                  <Chip tone="warn">fehlt</Chip>
                ) : (
                  zeiten.map((z) => (
                    <Chip key={z.id} tone="ok">
                      {formatStunden(z.minuten)} · {z.person} · {formatTagMonat(z.erfasstAm)}
                    </Chip>
                  ))
                )}
              </dd>
              <dt>Schon abgerechnet</dt>
              <dd>
                {erpTreffer.length > 0 ? (
                  <Chip tone="warn">
                    ja: {erpTreffer.map((e) => `${e.rechnungsnr} (§ ${e.ruleKey})`).join(", ")}
                  </Chip>
                ) : (
                  <Chip tone="neutral">nein, keine Position im ERP</Chip>
                )}
              </dd>
              <dt>Chance</dt>
              <dd className="flex flex-wrap items-center gap-2">
                {funde.length === 0 ? (
                  <span className="text-muted">noch keine</span>
                ) : (
                  funde.map((f) => (
                    <Link key={f.id} href={`/chancen/${f.id}`} className="flex items-center gap-2 hover:text-accent">
                      <span className="font-semibold">{f.id}</span>
                      <FindingStatusChip status={f.status} />
                      {f.summeCent > 0 && <span>{formatCent(f.summeCent)}</span>}
                      {f.status === "wartet" && <span className="text-warn">+ Zeit offen</span>}
                    </Link>
                  ))
                )}
              </dd>
            </dl>
            {offenerFund?.status === "wartet" && (
              <p className="mt-4 text-sm text-warn">Es fehlt der Zeitnachweis – ohne Eintrag gibt es keine Stundenposition.</p>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <ConfirmSubmit
          action={deleteCase}
          fields={{ caseId: fall.id }}
          question={`Vorgang ${fall.id} löschen? Die Aktivitäten wandern zurück in den Posteingang.`}
          className={button.danger}
        >
          Vorgang löschen
        </ConfirmSubmit>
      </div>
      <p className="mt-2 text-right text-xs text-muted">eröffnet am {formatDate(fall.eroeffnetAm)}</p>
    </>
  );
}
