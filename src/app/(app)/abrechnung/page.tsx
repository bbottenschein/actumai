import type { Metadata } from "next";
import Link from "next/link";
import { ExportButton, ReExportButton } from "@/features/abrechnung/export-controls";
import { quarterOf, quarterStats, ROEMISCH } from "@/features/abrechnung/logic";
import { getAbrechnung } from "@/features/abrechnung/queries";
import { StatusBar } from "@/features/abrechnung/status-bar";
import { Card } from "@/features/ui/card";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { appToday } from "@/lib/clock";
import { formatDate } from "@/lib/date";
import { buildCsv } from "@/lib/engine/export";
import { formatCent } from "@/lib/format";

export const metadata: Metadata = { title: "Abrechnung" };

export default async function AbrechnungPage() {
  const [{ funde, exporte, pending }, heute] = await Promise.all([getAbrechnung(), appToday()]);
  const q = quarterOf(heute);
  const stats = quarterStats(
    funde.map((f) => ({ status: f.status, summeCent: f.summeCent, freigegebenAm: f.freigegebenAm?.toISOString() ?? null })),
    heute,
  );
  const vorschau = pending.length ? buildCsv(pending).replace(/^﻿/, "") : "";
  const balken = [
    { label: "Freigegeben", cent: stats.freigegebenCent, cls: "bg-accent" },
    { label: "Rechnung gestellt", cent: stats.rechnungGestelltCent, cls: "bg-accent-hover" },
    { label: "Bezahlt", cent: stats.bezahltCent, cls: "bg-ok" },
  ];

  return (
    <>
      <PageHeader
        title="Abrechnung"
        meta={`Export für die Buchhaltung · Quartal ${ROEMISCH[q.q - 1]}/${q.jahr}`}
        actions={
          <Link href="/abrechnung/rechnungen" className={button.secondary}>
            ERP-Rechnungen
          </Link>
        }
      />

      {funde.length === 0 ? (
        <EmptyState title="Noch nichts abzurechnen" action={{ label: "Zu den Chancen", href: "/chancen" }}>
          Freigegebene Chancen erscheinen hier als Positionen für den CSV-Export an die Buchhaltung. Danach verfolgt
          ActumAI den Status bis zur Zahlung.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <Card title="Status">
            <ul className="space-y-6">
              {funde.map((f) => (
                <li key={f.id}>
                  <p className="mb-2 font-semibold">
                    <Link href={`/chancen/${f.id}`} className="hover:text-accent">
                      {f.id}
                    </Link>{" "}
                    · {f.mandat.wegName} · {f.fall.titel} · {formatCent(f.summeCent)}
                  </p>
                  <StatusBar
                    findingId={f.id}
                    status={f.status}
                    erkannt={f.createdAt}
                    freigegebenVon={f.freigegebenVon}
                    freigegebenAm={f.freigegebenAm}
                    exportId={f.exportId}
                    exportAm={f.exportAm}
                    rechnungGestelltAm={f.rechnungGestelltAm}
                    bezahltAm={f.bezahltAm}
                  />
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card
              title={pending.length ? "Nächster Export · Vorschau" : "Export"}
              aside="CSV für DOMUS / DATEV-Import"
            >
              {pending.length ? (
                <pre className="mb-4 overflow-x-auto rounded-lg border border-line bg-page p-4 font-mono text-xs leading-relaxed">
                  {vorschau}
                </pre>
              ) : (
                <p className="mb-4 text-sm text-muted">Alle freigegebenen Positionen sind exportiert.</p>
              )}
              <ExportButton anzahl={pending.length} />

              {exporte.length > 0 && (
                <ul className="mt-6 divide-y divide-line border-t border-line">
                  {exporte.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <span>
                        <strong>Export #{e.id}</strong> · {formatDate(e.erstelltAm.toISOString())} · {e.positionen}{" "}
                        {e.positionen === 1 ? "Position" : "Positionen"} · {formatCent(e.summeCent)}
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <a href={`/api/export/${e.id}`} className={button.secondary} download>
                          CSV herunterladen
                        </a>
                        {e.funde.map((fid) => (
                          <Link key={fid} href={`/chancen/${fid}/nachweis`} target="_blank" className={button.ghost}>
                            Nachweis {fid}
                          </Link>
                        ))}
                        <ReExportButton exportId={e.id} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title={`Quartal ${ROEMISCH[q.q - 1]}/${q.jahr}`}>
              <dl className="space-y-5">
                {balken.map((b) => {
                  const pct = stats.freigegebenCent ? Math.round((b.cent / stats.freigegebenCent) * 100) : 0;
                  return (
                    <div key={b.label}>
                      <dt className="text-sm">{b.label}</dt>
                      <dd>
                        <div
                          className="mt-1 h-3 overflow-hidden rounded-full bg-page"
                          role="meter"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={pct}
                          aria-label={`${b.label}: ${pct} %`}
                        >
                          <div className={`h-full rounded-full ${b.cls}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="mt-1 block font-semibold">{formatCent(b.cent)}</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </Card>
          </div>

          <Card title="Schutz vor Doppelversand">
            <p className="text-[15px]">
              Jede Position trägt eine eindeutige Referenz (z. B. {funde[0]?.id ?? "CH-1001"}-1). Wird sie ein zweites Mal
              exportiert, blockiert ActumAI den Export und nennt den ersten. Das Herunterladen eines bestehenden Exports
              erzeugt keinen neuen.
            </p>
          </Card>
        </div>
      )}
    </>
  );
}
