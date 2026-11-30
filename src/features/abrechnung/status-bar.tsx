import { button } from "@/features/ui/styles";
import { formatTagMonat } from "@/lib/format";
import { advanceFinding } from "./actions";
import { naechsterSchritt, stufen } from "./logic";
import type { FindingStatus } from "@/lib/db/schema";

type Props = {
  findingId: string;
  status: FindingStatus;
  erkannt: Date;
  freigegebenVon: string | null;
  freigegebenAm: Date | null;
  exportId: number | null;
  exportAm: Date | null;
  rechnungGestelltAm: Date | null;
  bezahltAm: Date | null;
};

const tag = (d: Date | null) => (d ? formatTagMonat(d.toISOString()) : "");

/** Entwurf 05: Erkannt → Freigegeben → Exportiert → Rechnung gestellt → Bezahlt. */
export function StatusBar(p: Props) {
  const s = stufen(p.status);
  const next = naechsterSchritt(p.status);
  const detail = [
    tag(p.erkannt),
    [p.freigegebenVon, tag(p.freigegebenAm)].filter(Boolean).join(", "),
    p.exportId ? `Export #${p.exportId}, ${tag(p.exportAm)}` : "",
    p.rechnungGestelltAm ? tag(p.rechnungGestelltAm) : p.status === "exportiert" ? "wartet auf ERP" : "",
    p.bezahltAm ? tag(p.bezahltAm) : "",
  ];
  return (
    <ol className="grid grid-cols-1 gap-2 sm:grid-cols-5">
      {s.map((stufe, i) => {
        const istNaechster = (i === 3 && next === "rechnung_gestellt") || (i === 4 && next === "bezahlt");
        return (
          <li
            key={stufe.key}
            aria-current={stufe.aktuell ? "step" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center text-sm ${
              stufe.aktuell
                ? "border-accent bg-accent font-semibold text-white"
                : stufe.erreicht
                  ? "border-ok/30 bg-ok-soft text-ok"
                  : "border-line bg-card text-muted"
            }`}
          >
            <span className="font-semibold">{stufe.titel}</span>
            {istNaechster ? (
              <form action={advanceFinding} className="mt-1">
                <input type="hidden" name="findingId" value={p.findingId} />
                <button type="submit" className={`${button.secondary} px-2 py-1 text-xs`}>
                  {i === 3 ? "als gestellt markieren" : "als bezahlt markieren"}
                </button>
              </form>
            ) : (
              detail[i] && <span className="text-xs">{detail[i]}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
