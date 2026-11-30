/** Reine Logik der Abrechnungsseite (Entwurf 05). */
import type { FindingStatus } from "@/lib/db/schema";

const REIHENFOLGE: FindingStatus[] = ["freigegeben", "exportiert", "rechnung_gestellt", "bezahlt"];

/** Quartal eines Datums: „2026-11-29“ → { jahr: 2026, q: 4, von: "2026-10-01", bis: "2026-12-31" }. */
export function quarterOf(isoDate: string) {
  const jahr = Number(isoDate.slice(0, 4));
  const q = Math.floor((Number(isoDate.slice(5, 7)) - 1) / 3) + 1;
  const startMonat = (q - 1) * 3 + 1;
  const endMonat = startMonat + 2;
  const letzterTag = new Date(Date.UTC(jahr, endMonat, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return { jahr, q, von: `${jahr}-${pad(startMonat)}-01`, bis: `${jahr}-${pad(endMonat)}-${pad(letzterTag)}` };
}

export const ROEMISCH = ["I", "II", "III", "IV"];

export type QuarterFinding = { status: FindingStatus; summeCent: number; freigegebenAm: string | null };

/** Quartalsbalken: alles, was im Quartal freigegeben wurde, und davon in Rechnung gestellt bzw. bezahlt. */
export function quarterStats(funde: QuarterFinding[], heute: string) {
  const { von, bis } = quarterOf(heute);
  const imQuartal = funde.filter((f) => {
    const d = f.freigegebenAm?.slice(0, 10);
    return d !== undefined && d >= von && d <= bis && REIHENFOLGE.includes(f.status);
  });
  const sum = (stati: FindingStatus[]) =>
    imQuartal.filter((f) => stati.includes(f.status)).reduce((s, f) => s + f.summeCent, 0);
  return {
    freigegebenCent: sum(REIHENFOLGE),
    rechnungGestelltCent: sum(["rechnung_gestellt", "bezahlt"]),
    bezahltCent: sum(["bezahlt"]),
  };
}

export type Stufe = { key: string; titel: string; erreicht: boolean; aktuell: boolean };

/** Statusleiste: Erkannt → Freigegeben → Exportiert → Rechnung gestellt → Bezahlt. */
export function stufen(status: FindingStatus): Stufe[] {
  const idx = REIHENFOLGE.indexOf(status); // -1 = noch nicht freigegeben
  const titel = ["Erkannt", "Freigegeben", "Exportiert", "Rechnung gestellt", "Bezahlt"];
  return titel.map((t, i) => ({
    key: t,
    titel: t,
    erreicht: i === 0 || i - 1 <= idx,
    aktuell: i - 1 === idx || (idx === -1 && i === 0),
  }));
}

/** Welcher manuelle Schritt ist als Nächstes möglich? */
export function naechsterSchritt(status: FindingStatus): "rechnung_gestellt" | "bezahlt" | null {
  if (status === "exportiert") return "rechnung_gestellt";
  if (status === "rechnung_gestellt") return "bezahlt";
  return null;
}
