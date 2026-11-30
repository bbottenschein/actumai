import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FindingActions } from "@/features/chancen/finding-actions";
import { freigabeMoeglich, OFFEN, rechenweg } from "@/features/chancen/logic";
import { getFindingDetail, markOpened } from "@/features/chancen/queries";
import { QUELLE_LABEL } from "@/features/faelle/labels";
import { Card } from "@/features/ui/card";
import { FindingStatusChip } from "@/features/ui/finding-status";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { formatDate, formatDateTimeShort } from "@/lib/date";
import { formatCent, formatMenge, formatStunden, formatTagMonat } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/chancen/[findingId]">): Promise<Metadata> {
  return { title: (await params).findingId };
}

export default async function PruefungPage({ params }: PageProps<"/chancen/[findingId]">) {
  const { findingId } = await params;
  if (!/^CH-\d{1,9}$/.test(findingId)) notFound();
  let detail = await getFindingDetail(findingId);
  if (!detail) notFound();
  if (await markOpened(findingId, detail.fund.status)) detail = (await getFindingDetail(findingId))!;
  const { fund, fall, mandat, positions, belege, zeiten, staff, klauseln } = detail;

  const offen = OFFEN.includes(fund.status);
  const moeglich = freigabeMoeglich(fund.status, fund.pruefschritte, positions.length);
  const offeneSchritte = fund.pruefschritte.filter((s) => !s.ok).map((s) => s.titel);
  const sperrgrund = moeglich
    ? null
    : fund.status === "wartet"
      ? "Es fehlt der Zeitnachweis – erst eintragen, dann freigeben."
      : offeneSchritte.length
        ? `Noch offen: ${offeneSchritte.join(", ")}.`
        : "Nichts abzurechnen.";
  const staffNames = staff.map((s) => s.name);

  const zaehlen = (q: string) => belege.filter((b) => b.quelle === q);
  const belegGruppen = [
    ["email", "E-Mails"],
    ["telefon", "Telefonnotizen"],
    ["kalender", "Kalendertermine"],
    ["protokoll", "Protokolle"],
  ] as const;

  return (
    <>
      <PageHeader
        title={fall.titel}
        crumbs={[{ label: "Chancen", href: "/chancen" }, { label: `WEG ${mandat.wegName}` }, { label: fund.id }]}
        actions={
          offen ? (
            <FindingActions
              findingId={fund.id}
              caseId={fall.id}
              staff={staffNames}
              vorschlag={staffNames.includes(fall.verantwortlich) ? fall.verantwortlich : (staffNames[0] ?? "")}
              freigabeMoeglich={moeglich}
              sperrgrund={sperrgrund}
            />
          ) : (
            <FindingStatusChip status={fund.status} />
          )
        }
      />

      {fund.status === "verworfen" && (
        <p className="mb-6 rounded-xl border border-line bg-card p-4 text-sm">
          <strong>Verworfen:</strong> {fund.verwurfsgrund}
          {fund.verworfenVon && <span className="text-muted"> · von {fund.verworfenVon}</span>}
        </p>
      )}
      {fund.freigegebenVon && fund.freigegebenAm && (
        <p className="mb-6 rounded-xl border border-ok/30 bg-ok-soft p-4 text-sm text-ok">
          Freigegeben von {fund.freigegebenVon} am {formatDate(fund.freigegebenAm.toISOString())} · <FindingStatusChip status={fund.status} />
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title="Abrechnungsvorschlag" aside="regelbasiert berechnet">
            {positions.length === 0 ? (
              <p className="text-sm text-muted">
                {fund.status === "wartet"
                  ? "Noch keine Position – es fehlt der Zeitnachweis."
                  : fund.status === "verworfen"
                    ? "Keine Positionen."
                    : "Keine abrechenbaren Positionen."}
              </p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">Position</th>
                      <th className="py-2 pr-3 font-medium">Grundlage</th>
                      <th className="py-2 pr-3 text-right font-medium">Menge</th>
                      <th className="py-2 pr-3 text-right font-medium">Satz</th>
                      <th className="py-2 text-right font-medium">Betrag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map(({ p }) => (
                      <tr key={p.id} className="border-b border-line align-top">
                        <td className="py-3 pr-3">
                          {p.bezeichnung}
                          <span className="block text-xs text-muted">{p.referenz}</span>
                        </td>
                        <td className="py-3 pr-3">{p.grundlage}</td>
                        <td className="py-3 pr-3 text-right whitespace-nowrap">
                          {formatMenge(p.mengeMilli)}
                          {p.einheit === "h" ? " h" : ""}
                        </td>
                        <td className="py-3 pr-3 text-right whitespace-nowrap">{formatCent(p.satzCent)}</td>
                        <td className="py-3 text-right whitespace-nowrap">{formatCent(p.betragCent)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4} className="pt-3 font-semibold">
                        Summe netto
                      </td>
                      <td className="pt-3 text-right font-bold whitespace-nowrap">
                        {formatCent(fund.summeCent)}
                        {fund.status === "wartet" && <span className="block text-xs font-normal text-warn">+ Zeit offen</span>}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            {positions.length > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-muted">Rechenweg</summary>
                <ul className="mt-2 space-y-1">
                  {positions.map(({ p }) => (
                    <li key={p.id}>
                      <span className="text-muted">{p.referenz}:</span> {rechenweg(p)}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </Card>

          <Card title="Prüfschritte" aside={fund.pruefschritte.every((s) => s.ok) ? "alle bestanden" : `${offeneSchritte.length} offen`}>
            <ul className="space-y-2 text-[15px]">
              {fund.pruefschritte.map((s) => (
                <li key={s.key} className="flex gap-2">
                  <span aria-hidden className={s.ok ? "text-ok" : "text-danger"}>
                    {s.ok ? "✓" : "✗"}
                  </span>
                  <span>
                    <span className="sr-only">{s.ok ? "bestanden: " : "offen: "}</span>
                    {s.titel}: {s.detail}
                  </span>
                </li>
              ))}
            </ul>
            {fund.pruefschritte.some((s) => s.key === "beleg" && !s.ok) && (
              <Link href={`/faelle/${fall.id}`} className={`${button.secondary} mt-4`}>
                Zuordnungen in der Fallakte prüfen
              </Link>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Vertragsbezug">
            {klauseln.length === 0 ? (
              <p className="text-sm text-muted">Keine bestätigten Klauseln.</p>
            ) : (
              <ul className="space-y-2 text-[15px]">
                {klauseln.map((k) => (
                  <li key={k.id}>
                    <strong>§ {k.ruleKey}</strong> {k.quelleKlauselText || k.bezeichnung}
                    <span className="block text-xs text-muted">
                      Version {k.vertrag.version}
                      {k.quelleSeite ? ` · Seite ${k.quelleSeite}` : ""}
                      {k.bestaetigtVon ? ` · bestätigt von ${k.bestaetigtVon}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/vertraege/${mandat.id}`} className={`${button.secondary} mt-4`}>
              Vertrag öffnen
            </Link>
          </Card>

          <Card title="Belege">
            <ul className="divide-y divide-line text-[15px]">
              {belegGruppen.map(([q, titel]) => {
                const items = zaehlen(q);
                if (items.length === 0) return null;
                return (
                  <li key={q}>
                    <details className="py-2">
                      <summary className="flex cursor-pointer justify-between">
                        <span>{titel}</span>
                        <span>{items.length} ›</span>
                      </summary>
                      <ul className="mt-2 space-y-1 text-sm text-muted">
                        {items.map((b) => (
                          <li key={b.id}>
                            {formatDateTimeShort(b.zeitpunkt)} · {b.betreff || QUELLE_LABEL[b.quelle]}
                            {b.zuordnungSicherheit === "pruefen" && <span className="text-warn"> · bitte prüfen</span>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                );
              })}
              {zeiten.map((z) => (
                <li key={z.id} className="flex justify-between py-2">
                  <span>Zeiteintrag {z.person}</span>
                  <span>
                    {formatStunden(z.minuten)} · {formatTagMonat(z.erfasstAm)}
                  </span>
                </li>
              ))}
              {belege.length === 0 && zeiten.length === 0 && <li className="py-2 text-sm text-muted">Keine Belege.</li>}
            </ul>
          </Card>

          <section className="rounded-xl border border-accent/30 bg-accent-soft p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Nachweis-Paket</h2>
            <p className="mt-2 text-[15px]">Rechenweg, Klauseln und Belegliste für Buchhaltung und Beirat – zum Drucken oder als PDF speichern.</p>
            <Link href={`/chancen/${fund.id}/nachweis`} target="_blank" className={`${button.secondary} mt-4`}>
              Vorschau
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
