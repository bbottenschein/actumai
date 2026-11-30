import Link from "next/link";
import { getCounts } from "@/features/home/queries";
import { firstSteps, nextStep } from "@/features/home/steps";
import { Card } from "@/features/ui/card";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";

export default async function OverviewPage() {
  const counts = await getCounts();
  const steps = firstSteps(counts);
  const next = nextStep(steps);
  const done = steps.filter((s) => s.done).length;

  return (
    <>
      <PageHeader title="Übersicht" meta={counts.verwaltungName || undefined} />

      <Card title="Erste Schritte" aside={`${done} von ${steps.length} erledigt`}>
        <p className="mb-4 text-sm text-muted">
          ActumAI findet Leistungen, die laut Verwaltervertrag gesondert vergütet werden dürfen, aber noch
          nicht abgerechnet sind. Leg Schritt für Schritt an, was eine Hausverwaltung hätte.
        </p>
        <ol className="divide-y divide-line">
          {steps.map((s) => {
            const isNext = next?.nr === s.nr;
            return (
              <li key={s.nr} className="flex items-start gap-4 py-3">
                <span
                  aria-hidden
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    s.done ? "bg-ok-soft text-ok" : isNext ? "bg-accent text-white" : "bg-page text-muted"
                  }`}
                >
                  {s.done ? "✓" : s.nr}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`font-medium ${s.done ? "text-muted line-through decoration-muted/40" : ""}`}>
                    {s.titel}
                    <span className="sr-only">{s.done ? " (erledigt)" : " (offen)"}</span>
                  </p>
                  <p className="text-sm text-muted">{s.text}</p>
                </div>
                {isNext && (
                  <Link href={s.href} className={button.primary}>
                    Los geht&apos;s
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      <p className="mt-4 text-sm text-muted">
        Nur fiktive Daten verwenden: keine echten Verträge, E-Mails oder Namen hochladen.
      </p>
    </>
  );
}
