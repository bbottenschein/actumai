import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rechenweg } from "@/features/chancen/logic";
import { PrintButton } from "@/features/chancen/print-button";
import { getFindingDetail } from "@/features/chancen/queries";
import { QUELLE_LABEL } from "@/features/faelle/labels";
import { getSettings } from "@/features/settings/queries";
import { FINDING_STATUS } from "@/features/ui/finding-status";
import { formatDate, formatDateTimeShort } from "@/lib/date";
import { formatCent, formatMenge, formatStunden } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/chancen/[findingId]/nachweis">): Promise<Metadata> {
  return { title: `Nachweis ${(await params).findingId}` };
}

/** Briefing 7.4: Nachweis-Paket als druckbare HTML-Seite (Rechenweg, Klauseln, Belegliste). */
export default async function NachweisPage({ params }: PageProps<"/chancen/[findingId]/nachweis">) {
  const { findingId } = await params;
  if (!/^CH-\d{1,9}$/.test(findingId)) notFound();
  const [detail, s] = await Promise.all([getFindingDetail(findingId), getSettings()]);
  if (!detail) notFound();
  const { fund, fall, mandat, positions, belege, zeiten, klauseln } = detail;
  const th = "border-b border-ink/30 py-1.5 pr-3 text-left font-semibold";
  const td = "border-b border-line py-1.5 pr-3 align-top";

  return (
    <article className="text-[13px] leading-relaxed text-ink">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">Leistungsnachweis · Sondervergütung</p>
          <h1 className="text-2xl font-bold">
            {fall.titel} – {fund.id}
          </h1>
          <p className="text-muted">
            {s.verwaltungName || "Verwaltung"} · WEG {mandat.wegName} (Objekt {mandat.objektId}) · Vorgang {fall.id}
          </p>
        </div>
        <PrintButton />
      </div>

      <section className="mb-6">
        <h2 className="mb-2 text-base font-semibold">Abrechnungsvorschlag</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>Referenz</th>
              <th className={th}>Position</th>
              <th className={th}>Grundlage</th>
              <th className={`${th} text-right`}>Menge</th>
              <th className={`${th} text-right`}>Satz</th>
              <th className={`${th} text-right`}>Betrag</th>
            </tr>
          </thead>
          <tbody>
            {positions.map(({ p }) => (
              <tr key={p.id}>
                <td className={td}>{p.referenz}</td>
                <td className={td}>{p.bezeichnung}</td>
                <td className={td}>{p.grundlage}</td>
                <td className={`${td} text-right`}>
                  {formatMenge(p.mengeMilli)}
                  {p.einheit === "h" ? " h" : ""}
                </td>
                <td className={`${td} text-right`}>{formatCent(p.satzCent)}</td>
                <td className={`${td} text-right`}>{formatCent(p.betragCent)}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} className="pt-2 font-semibold">
                Summe netto (zzgl. gesetzlicher Umsatzsteuer)
              </td>
              <td className="pt-2 text-right font-bold">{formatCent(fund.summeCent)}</td>
            </tr>
          </tbody>
        </table>
        <h3 className="mt-4 font-semibold">Rechenweg</h3>
        <ul className="list-disc pl-5">
          {positions.map(({ p }) => (
            <li key={p.id}>
              {p.referenz}: {rechenweg(p)}
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-base font-semibold">Vertragliche Grundlage</h2>
        <ul className="space-y-1">
          {klauseln.map((k) => (
            <li key={k.id}>
              <strong>§ {k.ruleKey}</strong> „{k.quelleKlauselText || k.bezeichnung}“
              <span className="text-muted">
                {" "}
                – Verwaltervertrag Version {k.vertrag.version}, gültig {formatDate(k.vertrag.gueltigVon)} bis{" "}
                {k.vertrag.gueltigBis ? formatDate(k.vertrag.gueltigBis) : "unbefristet"}
                {k.quelleSeite ? `, Seite ${k.quelleSeite}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {zeiten.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 text-base font-semibold">Zeitnachweis</h2>
          <ul>
            {zeiten.map((z) => (
              <li key={z.id}>
                {z.person}, erfasst am {formatDate(z.erfasstAm)}: {z.minuten} Min. ({formatStunden(z.minuten)})
                {z.notiz && <span className="text-muted"> – {z.notiz}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mb-6">
        <h2 className="mb-2 text-base font-semibold">Prüfschritte</h2>
        <ul>
          {fund.pruefschritte.map((p) => (
            <li key={p.key}>
              {p.ok ? "✓" : "✗"} {p.titel}: {p.detail}
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-6 break-inside-avoid">
        <h2 className="mb-2 text-base font-semibold">Belegliste ({belege.length})</h2>
        <table className="w-full">
          <thead>
            <tr>
              <th className={th}>Zeitpunkt</th>
              <th className={th}>Quelle</th>
              <th className={th}>Betreff</th>
              <th className={th}>Zuordnung</th>
            </tr>
          </thead>
          <tbody>
            {belege.map((b) => (
              <tr key={b.id}>
                <td className={`${td} whitespace-nowrap`}>{formatDateTimeShort(b.zeitpunkt)}</td>
                <td className={td}>{QUELLE_LABEL[b.quelle]}</td>
                <td className={td}>{b.betreff}</td>
                <td className={td}>{b.zuordnungGrund}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="border-t border-line pt-3 text-xs text-muted">
        Status: {FINDING_STATUS[fund.status].label}
        {fund.freigegebenVon && fund.freigegebenAm
          ? ` · freigegeben von ${fund.freigegebenVon} am ${formatDate(fund.freigegebenAm.toISOString())}`
          : " · noch nicht freigegeben"}
        {" · "}erstellt mit ActumAI (Prototyp, fiktive Daten)
      </footer>
    </article>
  );
}
