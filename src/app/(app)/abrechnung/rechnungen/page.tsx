import type { Metadata } from "next";
import { deleteInvoice } from "@/features/abrechnung/actions";
import { ErpImportForm, InvoiceForm } from "@/features/abrechnung/invoice-forms";
import { listInvoices } from "@/features/abrechnung/queries";
import { listMandateOptions } from "@/features/faelle/queries";
import { Card } from "@/features/ui/card";
import { ConfirmSubmit } from "@/features/ui/confirm-submit";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { formatDate } from "@/lib/date";
import { formatCent } from "@/lib/format";

export const metadata: Metadata = { title: "ERP-Rechnungen" };

export default async function RechnungenPage() {
  const [rows, mandates] = await Promise.all([listInvoices(), listMandateOptions()]);
  const stand = rows.reduce<Date | null>((m, r) => (!m || r.i.createdAt > m ? r.i.createdAt : m), null);

  return (
    <>
      <PageHeader
        title="ERP-Rechnungen"
        crumbs={[{ label: "Abrechnung", href: "/abrechnung" }, { label: "ERP-Rechnungen" }]}
        meta={stand ? `Stand ${formatDate(stand.toISOString())}` : "noch kein Import"}
      />
      <p className="mb-6 max-w-3xl text-sm text-muted">
        Bereits gestellte Rechnungen aus dem ERP. ActumAI schlägt nichts vor, was hier schon steht (gleicher Vorgang und
        gleiche Klausel) – Schutz vor doppelter Abrechnung.
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card title="Rechnungen" aside={`${rows.length}`}>
          {rows.length === 0 ? (
            <p className="text-sm text-muted">Noch keine Rechnungen importiert.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-muted">
                    <th className="py-2 pr-3 font-medium">Rechnung</th>
                    <th className="py-2 pr-3 font-medium">WEG</th>
                    <th className="py-2 pr-3 font-medium">Vorgang · §</th>
                    <th className="py-2 pr-3 text-right font-medium">Betrag</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2">
                      <span className="sr-only">Aktion</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ i, wegName, objektId }) => (
                    <tr key={i.id} className="border-b border-line last:border-0">
                      <td className="py-2 pr-3">
                        {i.rechnungsnr}
                        <span className="block text-xs text-muted">{formatDate(i.datum)}</span>
                      </td>
                      <td className="py-2 pr-3">
                        {wegName} <span className="text-muted">({objektId})</span>
                      </td>
                      <td className="py-2 pr-3">
                        {i.caseRef} · § {i.ruleKey}
                      </td>
                      <td className="py-2 pr-3 text-right">{formatCent(i.betragCent)}</td>
                      <td className="py-2 pr-3">{i.status}</td>
                      <td className="py-2 text-right">
                        <ConfirmSubmit
                          action={deleteInvoice}
                          fields={{ id: i.id }}
                          question={`Rechnung ${i.rechnungsnr} entfernen?`}
                          className={`${button.ghost} text-xs hover:text-danger`}
                        >
                          Entfernen
                        </ConfirmSubmit>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="CSV aus dem ERP importieren">
            <ErpImportForm />
          </Card>
          <Card title="Einzelne Rechnung erfassen">
            {mandates.length === 0 ? (
              <p className="text-sm text-muted">Zuerst eine WEG anlegen.</p>
            ) : (
              <InvoiceForm mandates={mandates} />
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
