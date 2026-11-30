import type { Metadata } from "next";
import Link from "next/link";
import { CaseForm } from "@/features/faelle/case-form";
import { countInbox, listCases, listMandateOptions } from "@/features/faelle/queries";
import { listStaff } from "@/features/settings/queries";
import { Card } from "@/features/ui/card";
import { Chip } from "@/features/ui/chip";
import { FindingStatusChip } from "@/features/ui/finding-status";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { KATEGORIE_LABEL } from "@/features/vertraege/labels";
import { berlinDate, formatDate } from "@/lib/date";
import { formatCent } from "@/lib/format";

export const metadata: Metadata = { title: "Fälle" };

export default async function FaellePage() {
  const [faelle, inbox, mandates, staff] = await Promise.all([listCases(), countInbox(), listMandateOptions(), listStaff()]);

  return (
    <>
      <PageHeader
        title="Fälle"
        actions={
          <Link href="/faelle/posteingang" className={inbox > 0 ? button.primary : button.secondary}>
            Posteingang{inbox > 0 ? ` (${inbox})` : ""}
          </Link>
        }
      />

      {faelle.length > 0 ? (
        <div className="mb-6 relative overflow-x-auto rounded-xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="px-5 py-3 font-medium">Vorgang</th>
                <th className="px-5 py-3 font-medium">WEG</th>
                <th className="px-5 py-3 font-medium">Kategorie</th>
                <th className="px-5 py-3 font-medium">Eröffnet</th>
                <th className="px-5 py-3 font-medium">Quellen</th>
                <th className="px-5 py-3 font-medium">Chance</th>
              </tr>
            </thead>
            <tbody>
              {faelle.map((f) => (
                <tr key={f.id} className="border-b border-line last:border-0 hover:bg-page">
                  <td className="px-5 py-3">
                    <Link href={`/faelle/${f.id}`} className="font-semibold hover:text-accent">
                      {f.titel}
                    </Link>
                    <span className="block text-xs text-muted">{f.id}</span>
                  </td>
                  <td className="px-5 py-3">{f.wegName}</td>
                  <td className="px-5 py-3 text-muted">{KATEGORIE_LABEL[f.kategorie]}</td>
                  <td className="px-5 py-3 text-muted">{formatDate(f.eroeffnetAm)}</td>
                  <td className="px-5 py-3">
                    {f.aktivitaeten}
                    {f.zuPruefen > 0 && (
                      <span className="ml-2">
                        <Chip tone="warn">{f.zuPruefen} prüfen</Chip>
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {f.fund ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <FindingStatusChip status={f.fund.status} />
                        {f.fund.summeCent > 0 && <span className="font-medium">{formatCent(f.fund.summeCent)}</span>}
                      </span>
                    ) : (
                      <span className="text-muted">–</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mb-6 text-sm text-muted">
          Ein Vorgang bündelt alles zu einem Anliegen, etwa einem Wasserschaden: E-Mails, Anrufe, Termine, Protokolle
          und die erfasste Zeit. Vorgänge entstehen von Hand oder aus einem Vorschlag der KI im Posteingang.
        </p>
      )}

      <Card title="Vorgang anlegen">
        {mandates.length === 0 ? (
          <p className="text-sm text-muted">
            Zuerst unter <Link href="/vertraege" className="text-accent underline">Verträge</Link> eine WEG anlegen.
          </p>
        ) : (
          <CaseForm mandates={mandates} staff={staff} heute={berlinDate()} />
        )}
      </Card>
    </>
  );
}
