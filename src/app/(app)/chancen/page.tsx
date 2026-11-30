import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChancenFilter } from "@/features/chancen/filter";
import { Kpis } from "@/features/chancen/kpis";
import { betragText, computeKpis, FREIGEGEBEN, nachweis, OFFEN } from "@/features/chancen/logic";
import { listFindings, listMandateFilter } from "@/features/chancen/queries";
import { RequestTimeButton } from "@/features/chancen/request-time";
import { getSettings } from "@/features/settings/queries";
import { Chip } from "@/features/ui/chip";
import { EmptyState } from "@/features/ui/empty-state";
import { FindingStatusChip } from "@/features/ui/finding-status";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { appToday } from "@/lib/clock";

export const metadata: Metadata = { title: "Chancen" };

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export default async function ChancenPage({ searchParams }: PageProps<"/chancen">) {
  const { status, weg } = await searchParams;
  const [alle, mandates, heute, s] = await Promise.all([listFindings(), listMandateFilter(), appToday(), getSettings()]);
  const kpis = computeKpis(
    alle.map((f) => ({ status: f.status, summeCent: f.summeCent, freigegebenAm: f.freigegebenAmIso })),
    heute.slice(0, 7),
  );

  const sichtbar = alle.filter((f) => {
    if (typeof weg === "string" && weg && f.mandat.id !== weg) return false;
    if (status === "offen") return OFFEN.includes(f.status);
    if (status === "abgerechnet") return FREIGEGEBEN.includes(f.status) && f.status !== "freigegeben";
    if (typeof status === "string" && status) return f.status === status;
    return true;
  });
  // Offene zuerst, dann nach Datum.
  const rang = (st: string) => (["neu", "in_pruefung", "wartet"].includes(st) ? 0 : st === "verworfen" ? 2 : 1);
  sichtbar.sort((a, b) => rang(a.status) - rang(b.status));

  const monat = `${MONATE[Number(heute.slice(5, 7)) - 1]} ${heute.slice(0, 4)}`;

  return (
    <>
      <PageHeader title="Chancen" meta={[s.verwaltungName, monat].filter(Boolean).join(" · ")} />
      <Kpis k={kpis} />

      {alle.length === 0 ? (
        <EmptyState title="Noch keine Chancen" action={{ label: "Zu den Fällen", href: "/faelle" }}>
          Chancen entstehen, sobald eine bestätigte Vertragsregel auf erfasste Leistungen trifft – zum Beispiel ein
          durchgeführter Ortstermin oder ein Schadensfall mit eingetragener Zeit.
        </EmptyState>
      ) : (
        <>
          <Suspense>
            <ChancenFilter mandates={mandates} />
          </Suspense>
          <div className="relative overflow-x-auto rounded-xl border border-line bg-card shadow-sm">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="px-5 py-3 font-medium">WEG</th>
                  <th className="px-5 py-3 font-medium">Vorgang</th>
                  <th className="px-5 py-3 font-medium">Regel</th>
                  <th className="px-5 py-3 text-right font-medium">Betrag</th>
                  <th className="px-5 py-3 font-medium">Nachweis</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3">
                    <span className="sr-only">Aktion</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sichtbar.map((f) => {
                  const n = nachweis(f.status, f.pruefschritte, f.verworfenVon !== null);
                  return (
                    <tr key={f.id} className={`border-b border-line last:border-0 ${f.status === "neu" ? "bg-accent-soft/40" : ""}`}>
                      <td className="px-5 py-3 font-semibold">{f.mandat.wegName}</td>
                      <td className="px-5 py-3">
                        {f.fall.titel}
                        <span className="block text-xs text-muted">
                          {f.id} · {f.fall.id}
                        </span>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">{f.regeln.length ? `§ ${f.regeln.join(", ")}` : "–"}</td>
                      <td className={`px-5 py-3 text-right whitespace-nowrap ${f.status === "neu" ? "font-bold" : ""}`}>
                        {betragText(f.status, f.summeCent)}
                      </td>
                      <td className="px-5 py-3">
                        <Chip tone={n.tone}>{n.label}</Chip>
                      </td>
                      <td className="px-5 py-3">
                        <FindingStatusChip status={f.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {f.status === "wartet" ? (
                          <span className="flex flex-wrap justify-end gap-2">
                            <RequestTimeButton person={f.fall.verantwortlich} />
                            <Link href={`/chancen/${f.id}`} className={button.ghost}>
                              Öffnen
                            </Link>
                          </span>
                        ) : (
                          <Link
                            href={`/chancen/${f.id}`}
                            className={f.status === "neu" ? button.primary : button.secondary}
                          >
                            {f.status === "neu" ? "Prüfen" : f.status === "verworfen" ? "Details" : "Öffnen"}
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {sichtbar.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-8 text-center text-muted">
                      Keine Chancen für diesen Filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
