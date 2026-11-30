import type { Metadata } from "next";
import Link from "next/link";
import { listStaff } from "@/features/settings/queries";
import { Card } from "@/features/ui/card";
import { Chip } from "@/features/ui/chip";
import { PageHeader } from "@/features/ui/page-header";
import { MandateForm } from "@/features/vertraege/mandate-form";
import { listMandateOverview } from "@/features/vertraege/queries";
import { formatDate } from "@/lib/date";

export const metadata: Metadata = { title: "Verträge" };

export default async function VertraegePage() {
  const [mandate, staff] = await Promise.all([listMandateOverview(), listStaff()]);

  return (
    <>
      <PageHeader title="Verträge" meta={`${mandate.length} ${mandate.length === 1 ? "Mandat" : "Mandate"}`} />

      {mandate.length > 0 && (
        <div className="mb-6 relative overflow-x-auto rounded-xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="px-5 py-3 font-medium">WEG</th>
                <th className="px-5 py-3 font-medium">Objekt</th>
                <th className="px-5 py-3 font-medium">Vertrag</th>
                <th className="px-5 py-3 font-medium">Regeln</th>
                <th className="px-5 py-3 font-medium">Verantwortlich</th>
              </tr>
            </thead>
            <tbody>
              {mandate.map((m) => (
                <tr key={m.id} className="border-b border-line last:border-0 hover:bg-page">
                  <td className="px-5 py-3 font-semibold">
                    <Link href={`/vertraege/${m.id}`} className="hover:text-accent">
                      {m.wegName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-muted">{m.objektId}</td>
                  <td className="px-5 py-3">
                    {m.vertrag ? (
                      <span>
                        Version {m.vertrag.version} · ab {formatDate(m.vertrag.gueltigVon)}
                      </span>
                    ) : (
                      <span className="text-muted">noch keiner</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span className="flex flex-wrap gap-1.5">
                      {m.bestaetigt > 0 && <Chip tone="ok">{m.bestaetigt} bestätigt</Chip>}
                      {m.zuPruefen > 0 && <Chip tone="warn">{m.zuPruefen} zu prüfen</Chip>}
                      {m.bestaetigt + m.zuPruefen === 0 && <span className="text-muted">–</span>}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-muted">{m.verantwortlichName ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Card title={mandate.length === 0 ? "Erstes Mandat anlegen" : "Mandat anlegen"}>
        <p className="mb-4 text-sm text-muted">
          Eine WEG, die eure Verwaltung betreut. Danach lädst du ihren Verwaltervertrag hoch.
        </p>
        <MandateForm staff={staff} />
      </Card>
    </>
  );
}
