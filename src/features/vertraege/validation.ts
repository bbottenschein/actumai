import { z } from "zod";
import { parseEuroToCent } from "@/lib/money-input";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte ein Datum wählen.");

export const mandateSchema = z.object({
  wegName: z.string().trim().min(2, "Bitte den Namen der WEG angeben.").max(80),
  objektId: z
    .string()
    .trim()
    .min(1, "Bitte die Objekt-Nummer angeben.")
    .max(20)
    .regex(/^[\w-]+$/, "Objekt-Nummer: nur Buchstaben, Ziffern und Bindestrich."),
  adresse: z.string().trim().max(160),
  aliase: z
    .string()
    .trim()
    .max(500)
    .transform((s) => [...new Set(s.split(/[,;\n]/).map((a) => a.trim()).filter(Boolean))]),
  einheiten: z
    .string()
    .trim()
    .transform((s, ctx) => {
      const n = s === "" ? 0 : Number(s);
      if (!Number.isInteger(n) || n < 0 || n > 100000) {
        ctx.addIssue({ code: "custom", message: "Einheiten: bitte eine ganze Zahl eingeben." });
        return z.NEVER;
      }
      return n;
    }),
  grundhonorar: z
    .string()
    .trim()
    .transform((s, ctx) => {
      if (s === "") return 0;
      const cent = parseEuroToCent(s);
      if (cent === null) {
        ctx.addIssue({ code: "custom", message: "Grundhonorar: bitte einen Betrag wie „29,00“ eingeben." });
        return z.NEVER;
      }
      return cent;
    }),
  verantwortlich: z
    .string()
    .trim()
    .transform((s) => (s === "" ? null : s))
    .pipe(z.uuid("Unbekannte Person.").nullable()),
});

export type MandateInput = z.output<typeof mandateSchema>;

export function parseMandateForm(fd: FormData) {
  const get = (k: string) => String(fd.get(k) ?? "");
  return mandateSchema.safeParse({
    wegName: get("wegName"),
    objektId: get("objektId"),
    adresse: get("adresse"),
    aliase: get("aliase"),
    einheiten: get("einheiten"),
    grundhonorar: get("grundhonorar"),
    verantwortlich: get("verantwortlich"),
  });
}

export const contractMetaSchema = z
  .object({
    version: z
      .string()
      .trim()
      .transform((s, ctx) => {
        const n = Number(s || "1");
        if (!Number.isInteger(n) || n < 1 || n > 999) {
          ctx.addIssue({ code: "custom", message: "Version: bitte eine ganze Zahl ab 1." });
          return z.NEVER;
        }
        return n;
      }),
    gueltigVon: isoDate,
    gueltigBis: z.union([isoDate, z.literal("")]).transform((s) => (s === "" ? null : s)),
    text: z.string().max(400_000, "Der Text ist zu lang (höchstens 400.000 Zeichen)."),
  })
  .refine((c) => c.gueltigBis === null || c.gueltigBis >= c.gueltigVon, {
    message: "„Gültig bis“ liegt vor „gültig von“.",
  });

export function parseContractMeta(fd: FormData) {
  const get = (k: string) => String(fd.get(k) ?? "");
  return contractMetaSchema.safeParse({
    version: get("version"),
    gueltigVon: get("gueltigVon"),
    gueltigBis: get("gueltigBis"),
    text: get("text"),
  });
}

/** Ein Vertrag gilt als geprüft, sobald es Regeln gibt und keine mehr „zu prüfen“ ist. */
export function contractStatusFor(ruleStatuses: string[]): "hochgeladen" | "geprueft" {
  return ruleStatuses.length > 0 && !ruleStatuses.includes("vorgeschlagen") ? "geprueft" : "hochgeladen";
}

/** Überschneiden sich zwei Laufzeiten? (null = unbefristet) */
export function overlaps(
  a: { gueltigVon: string; gueltigBis: string | null },
  b: { gueltigVon: string; gueltigBis: string | null },
): boolean {
  const aEnd = a.gueltigBis ?? "9999-12-31";
  const bEnd = b.gueltigBis ?? "9999-12-31";
  return a.gueltigVon <= bEnd && b.gueltigVon <= aEnd;
}
