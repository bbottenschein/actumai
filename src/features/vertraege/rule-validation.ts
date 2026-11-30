import { z } from "zod";
import type { RuleBasis, RuleKategorie, RuleTyp } from "@/lib/db/schema";
import { parseEuroToCent } from "@/lib/money-input";

/** Felder einer Regel, wie sie gespeichert werden (Beträge in Cent). */
export type RuleFields = {
  ruleKey: string;
  bezeichnung: string;
  typ: RuleTyp | null;
  kategorie: RuleKategorie | null;
  triggerMin: number | null;
  basis: RuleBasis | null;
  satzCent: number | null;
  betragCent: number | null;
  bedingungText: string;
  quelleKlauselText: string;
  quelleSeite: number | null;
};

const optionalInt = z
  .string()
  .trim()
  .transform((s, ctx) => {
    if (s === "") return null;
    const n = Number(s);
    if (!Number.isInteger(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Bitte eine ganze Zahl ≥ 0 eingeben." });
      return z.NEVER;
    }
    return n;
  });

const euro = (feld: string) =>
  z
    .string()
    .trim()
    .transform((s, ctx) => {
      if (s === "") return null;
      const cent = parseEuroToCent(s);
      if (cent === null) {
        ctx.addIssue({ code: "custom", message: `${feld}: bitte einen Betrag wie „78,00“ eingeben.` });
        return z.NEVER;
      }
      return cent;
    });

const ruleFormSchema = z.object({
  ruleKey: z.string().trim().min(1, "Bitte die Klausel-Nummer angeben (z. B. 5.3).").max(20),
  bezeichnung: z.string().trim().min(2, "Bitte eine Bezeichnung angeben.").max(80),
  typ: z.enum(["zeit", "pauschale", ""]).transform((v) => (v === "" ? null : v)),
  kategorie: z.enum(["schaden", "ortstermin", "beirat", "etv", "mahnwesen", ""]).transform((v) => (v === "" ? null : v)),
  triggerMin: optionalInt,
  basis: z.enum(["gesamt", "ueberschreitung", ""]).transform((v) => (v === "" ? null : v)),
  satz: euro("Stundensatz"),
  betrag: euro("Betrag"),
  bedingungText: z.string().trim().max(500),
  quelleKlauselText: z.string().trim().max(2000),
  quelleSeite: optionalInt,
});

/** Liest eine Regel aus einem Formular. Felder, die zum Typ nicht passen, werden geleert. */
export function parseRuleForm(formData: FormData): { ok: true; rule: RuleFields } | { ok: false; error: string } {
  const get = (k: string) => String(formData.get(k) ?? "");
  const parsed = ruleFormSchema.safeParse({
    ruleKey: get("ruleKey"),
    bezeichnung: get("bezeichnung"),
    typ: get("typ"),
    kategorie: get("kategorie"),
    triggerMin: get("triggerMin"),
    basis: get("basis"),
    satz: get("satz"),
    betrag: get("betrag"),
    bedingungText: get("bedingungText"),
    quelleKlauselText: get("quelleKlauselText"),
    quelleSeite: get("quelleSeite"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Eingabe ungültig." };
  const d = parsed.data;
  const zeit = d.typ === "zeit";
  return {
    ok: true,
    rule: {
      ruleKey: d.ruleKey.replace(/^§\s*/, ""),
      bezeichnung: d.bezeichnung,
      typ: d.typ,
      kategorie: d.kategorie,
      triggerMin: zeit ? d.triggerMin : null,
      basis: zeit ? (d.basis ?? "gesamt") : null,
      satzCent: zeit ? d.satz : null,
      betragCent: d.typ === "pauschale" ? d.betrag : null,
      bedingungText: d.bedingungText,
      quelleKlauselText: d.quelleKlauselText,
      quelleSeite: d.quelleSeite,
    },
  };
}

/** Warum eine Regel (noch) nicht bestätigt werden kann – oder null, wenn sie vollständig ist. */
export function confirmBlocker(rule: RuleFields): string | null {
  if (!rule.typ) return "Typ fehlt (Zeit oder Pauschale).";
  if (!rule.kategorie) return "Kategorie fehlt.";
  if (rule.typ === "zeit") {
    if (!rule.satzCent || rule.satzCent <= 0) return "Stundensatz fehlt.";
    if (!rule.basis) return "Basis fehlt (gesamter Aufwand oder nur Überschreitung).";
  }
  if (rule.typ === "pauschale" && (!rule.betragCent || rule.betragCent <= 0)) return "Betrag fehlt.";
  return null;
}
