import { highlight } from "./highlight";
import type { ContractWithRules } from "./queries";

/** Vertragstext mit markierten Klauseln. Seiten ohne Treffer sind eingeklappt. */
export function ContractText({ vertrag }: { vertrag: ContractWithRules }) {
  const quotes = vertrag.regeln
    .filter((r) => r.quelleKlauselText.trim())
    .map((r) => ({
      ruleKey: r.ruleKey,
      text: r.quelleKlauselText,
      art: r.status === "gesperrt" ? ("gesperrt" as const) : ("regel" as const),
    }));
  const seiten = vertrag.seiten.length ? vertrag.seiten : [vertrag.volltext];
  const pages = seiten.map((text, i) => ({ nr: i + 1, segments: highlight(text, quotes) }));
  const multi = pages.length > 1;

  return (
    <div className="space-y-3">
      {pages.map((p) => {
        const hit = p.segments.some((s) => s.mark);
        const body = (
          <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed">
            {p.segments.map((s, i) =>
              s.mark ? (
                <a
                  key={i}
                  href={`#regel-${s.mark.ruleKey}`}
                  title={`§ ${s.mark.ruleKey}`}
                  className={`rounded-sm px-0.5 no-underline decoration-2 underline-offset-4 ${
                    s.mark.art === "gesperrt"
                      ? "bg-mark text-ink underline decoration-mark-line"
                      : "bg-accent-soft text-ink underline decoration-accent"
                  }`}
                >
                  {s.text}
                </a>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </div>
        );
        if (!multi) return <div key={p.nr}>{body}</div>;
        return (
          <details key={p.nr} open={hit} className="rounded-lg border border-line px-4 py-2">
            <summary className="cursor-pointer text-sm text-muted">
              Seite {p.nr} von {pages.length}
              {hit ? " · Klauseln erkannt" : ""}
            </summary>
            <div className="pt-3 pb-2">{body}</div>
          </details>
        );
      })}
    </div>
  );
}
