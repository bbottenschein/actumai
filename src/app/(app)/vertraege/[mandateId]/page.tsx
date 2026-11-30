import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/features/ui/card";
import { Chip } from "@/features/ui/chip";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { deleteContract, deleteMandate } from "@/features/vertraege/actions";
import { ContractForm } from "@/features/vertraege/contract-form";
import { ContractText } from "@/features/vertraege/contract-text";
import { MandateForm } from "@/features/vertraege/mandate-form";
import { getMandateDetail } from "@/features/vertraege/queries";
import { RuleCard } from "@/features/vertraege/rule-card";
import { RuleForm } from "@/features/vertraege/rule-form";
import { SuggestForm } from "@/features/vertraege/suggest-form";
import { ConfirmSubmit } from "@/features/ui/confirm-submit";
import { formatDate } from "@/lib/date";

// Der Regelvorschlag der KI kann bei langen Verträgen dauern.
export const maxDuration = 120;

export const metadata: Metadata = { title: "Vertrag" };

export default async function MandatPage({ params, searchParams }: PageProps<"/vertraege/[mandateId]">) {
  const { mandateId } = await params;
  const { v } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(mandateId)) notFound();
  const detail = await getMandateDetail(mandateId);
  if (!detail) notFound();
  const { mandat, vertraege, staff } = detail;

  const vertrag = vertraege.find((c) => String(c.version) === v) ?? vertraege[0] ?? null;
  const nextVersion = Math.max(0, ...vertraege.map((c) => c.version)) + 1;
  const staffNames = staff.map((s) => s.name);

  return (
    <>
      <PageHeader
        title={`Verwaltervertrag WEG ${mandat.wegName}`}
        crumbs={[{ label: "Verträge", href: "/vertraege" }, { label: `WEG ${mandat.wegName}` }]}
        meta={
          vertrag
            ? `gültig ${formatDate(vertrag.gueltigVon)} – ${vertrag.gueltigBis ? formatDate(vertrag.gueltigBis) : "unbefristet"} · Version ${vertrag.version}`
            : `Objekt ${mandat.objektId}`
        }
      />

      {vertraege.length > 1 && (
        <nav aria-label="Vertragsversionen" className="mb-4 flex flex-wrap gap-2">
          {vertraege.map((c) => (
            <Link
              key={c.id}
              href={`/vertraege/${mandat.id}?v=${c.version}`}
              aria-current={c.id === vertrag?.id ? "page" : undefined}
              className={c.id === vertrag?.id ? button.primary : button.secondary}
            >
              Version {c.version}
            </Link>
          ))}
        </nav>
      )}

      {vertrag ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div>
            <Card>
              <ContractText vertrag={vertrag} />
            </Card>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
              <span>
                Quelle: {vertrag.dateiname}
                {vertrag.seiten.length > 1 && ` · ${vertrag.seiten.length} Seiten`}
              </span>
              <ConfirmSubmit
                action={deleteContract}
                fields={{ id: vertrag.id }}
                question={`Version ${vertrag.version} mit allen Regeln löschen?`}
                className={`${button.ghost} hover:text-danger`}
              >
                Version löschen
              </ConfirmSubmit>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Regeln</h2>
              {vertrag.status === "geprueft" ? <Chip tone="ok">Vertrag geprüft</Chip> : <Chip tone="neutral">Regeln offen</Chip>}
            </div>
            <SuggestForm contractId={vertrag.id} hasRules={vertrag.regeln.length > 0} />
            {vertrag.regeln.length === 0 && (
              <p className="text-sm text-muted">
                Noch keine Regeln. Die KI liest den Vertrag und schlägt Regeln vor – jede Regel wirkt erst, wenn
                jemand sie bestätigt. Du kannst Regeln auch von Hand anlegen.
              </p>
            )}
            {vertrag.regeln.map((r) => (
              <RuleCard key={`${r.id}-${r.version}-${r.status}`} rule={r} staff={staffNames} />
            ))}
            <details className="rounded-xl border border-dashed border-line bg-card p-5">
              <summary className="cursor-pointer font-semibold">Regel von Hand anlegen</summary>
              <div className="mt-4">
                <RuleForm contractId={vertrag.id} />
              </div>
            </details>
          </div>
        </div>
      ) : (
        <Card title="Verwaltervertrag hochladen">
          <p className="mb-4 text-sm text-muted">
            Lade den Vertrag als PDF hoch oder füge den Text ein. Danach schlägt die KI Regeln für die Sondervergütung vor.
          </p>
          <ContractForm mandateId={mandat.id} nextVersion={1} />
        </Card>
      )}

      <div className="mt-8 grid gap-6">
        {vertrag && (
          <details className="rounded-xl border border-line bg-card p-5 shadow-sm">
            <summary className="cursor-pointer font-semibold">Neue Vertragsversion hinzufügen</summary>
            <div className="mt-4">
              <ContractForm mandateId={mandat.id} nextVersion={nextVersion} />
            </div>
          </details>
        )}
        <details className="rounded-xl border border-line bg-card p-5 shadow-sm">
          <summary className="cursor-pointer font-semibold">Mandatsdaten</summary>
          <div className="mt-4">
            <MandateForm staff={staff} mandat={mandat} />
            <div className="mt-6 border-t border-line pt-4">
              <ConfirmSubmit
                action={deleteMandate}
                fields={{ id: mandat.id }}
                question={`WEG ${mandat.wegName} mit allen Verträgen, Regeln und Vorgängen löschen?`}
                className={button.danger}
              >
                Mandat löschen
              </ConfirmSubmit>
            </div>
          </div>
        </details>
      </div>
    </>
  );
}
