import { z } from "zod";
import { berlinLocalToDate } from "@/lib/date";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte ein Datum wählen.");
const liste = z
  .string()
  .max(1000)
  .transform((s) => [...new Set(s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean))]);

export const caseSchema = z.object({
  mandateId: z.uuid("Bitte eine WEG wählen."),
  titel: z.string().trim().min(3, "Bitte einen Titel angeben.").max(100),
  kategorie: z.enum(["schaden", "ortstermin", "beirat", "etv", "mahnwesen"], "Bitte eine Kategorie wählen."),
  eroeffnetAm: isoDate,
  verantwortlich: z.string().trim().max(80),
  schluesselwoerter: liste,
  schadennummern: liste,
});

export function parseCaseForm(fd: FormData) {
  const get = (k: string) => String(fd.get(k) ?? "");
  return caseSchema.safeParse({
    mandateId: get("mandateId"),
    titel: get("titel"),
    kategorie: get("kategorie"),
    eroeffnetAm: get("eroeffnetAm"),
    verantwortlich: get("verantwortlich"),
    schluesselwoerter: get("schluesselwoerter"),
    schadennummern: get("schadennummern"),
  });
}

/** Nächste Vorgangsnummer im Muster F-JJMM-NNN (Monat der Eröffnung). */
export function nextCaseId(eroeffnetAm: string, existing: string[]): string {
  const prefix = `F-${eroeffnetAm.slice(2, 4)}${eroeffnetAm.slice(5, 7)}-`;
  const used = existing
    .filter((id) => id.startsWith(prefix))
    .map((id) => Number.parseInt(id.slice(prefix.length), 10))
    .filter((n) => Number.isFinite(n));
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(next).padStart(3, "0")}`;
}

export const activitySchema = z.object({
  quelle: z.enum(["email", "telefon", "kalender", "protokoll"], "Bitte die Quelle wählen."),
  zeitpunkt: z.string().transform((s, ctx) => {
    const d = berlinLocalToDate(s);
    if (!d) {
      ctx.addIssue({ code: "custom", message: "Bitte Datum und Uhrzeit angeben." });
      return z.NEVER;
    }
    return d;
  }),
  absender: z.string().trim().max(200),
  empfaenger: z.string().trim().max(200),
  betreff: z.string().trim().max(300),
  text: z.string().trim().max(20000),
  durchgefuehrt: z.boolean(),
  regelbetreuung: z.boolean(),
  beiratAusserordentlich: z.boolean(),
});

export function parseActivityForm(fd: FormData) {
  const get = (k: string) => String(fd.get(k) ?? "");
  const parsed = activitySchema.safeParse({
    quelle: get("quelle"),
    zeitpunkt: get("zeitpunkt"),
    absender: get("absender"),
    empfaenger: get("empfaenger"),
    betreff: get("betreff"),
    text: get("text"),
    durchgefuehrt: fd.get("durchgefuehrt") === "on",
    regelbetreuung: fd.get("regelbetreuung") === "on",
    beiratAusserordentlich: fd.get("beiratAusserordentlich") === "on",
  });
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Eingabe ungültig." };
  const d = parsed.data;
  if (!d.betreff && !d.text) return { ok: false as const, error: "Bitte einen Betreff oder Text angeben." };
  // Merkmale nur dort, wo sie Sinn ergeben.
  const flags =
    d.quelle === "kalender"
      ? { durchgefuehrt: d.durchgefuehrt, regelbetreuung: d.regelbetreuung }
      : d.quelle === "protokoll"
        ? { beirat_ausserordentlich: d.beiratAusserordentlich }
        : {};
  return {
    ok: true as const,
    activity: {
      quelle: d.quelle,
      zeitpunkt: d.zeitpunkt,
      absender: d.absender,
      empfaenger: d.empfaenger,
      betreff: d.betreff,
      text: d.text,
      flags,
    },
  };
}
