/**
 * Markiert die zitierten Klauseln im Vertragstext (Entwurf 01: grün = Regel, gelb = gesperrt).
 * Der Abgleich ignoriert Unterschiede bei Leerraum und Zeilenumbrüchen.
 */
export type Mark = { ruleKey: string; art: "regel" | "gesperrt" };
export type Segment = { text: string; mark: Mark | null };

type Quote = { ruleKey: string; text: string; art: Mark["art"] };

/** Baut ein Suchmuster, das beliebigen Leerraum zwischen den Wörtern zulässt. */
function pattern(quote: string): RegExp | null {
  const words = quote.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(escaped.join("\\s+"), "i");
}

export function highlight(text: string, quotes: Quote[]): Segment[] {
  const ranges: { start: number; end: number; mark: Mark }[] = [];
  for (const q of quotes) {
    const re = pattern(q.text);
    const m = re?.exec(text);
    if (!m) continue;
    const start = m.index;
    const end = start + m[0].length;
    // Überlappungen: die zuerst gefundene Klausel gewinnt.
    if (ranges.some((r) => start < r.end && r.start < end)) continue;
    ranges.push({ start, end, mark: { ruleKey: q.ruleKey, art: q.art } });
  }
  ranges.sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  let pos = 0;
  for (const r of ranges) {
    if (r.start > pos) segments.push({ text: text.slice(pos, r.start), mark: null });
    segments.push({ text: text.slice(r.start, r.end), mark: r.mark });
    pos = r.end;
  }
  if (pos < text.length) segments.push({ text: text.slice(pos), mark: null });
  return segments;
}
