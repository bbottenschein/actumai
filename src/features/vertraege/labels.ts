import type { RuleBasis, RuleKategorie, RuleStatus, RuleTyp } from "@/lib/db/schema";

export const KATEGORIEN: RuleKategorie[] = ["schaden", "ortstermin", "beirat", "etv", "mahnwesen"];

export const KATEGORIE_LABEL: Record<RuleKategorie, string> = {
  schaden: "Schadensmanagement",
  ortstermin: "Ortstermin",
  beirat: "Beirat",
  etv: "Eigentümerversammlung",
  mahnwesen: "Mahnwesen",
};

export const TYP_LABEL: Record<RuleTyp, string> = { zeit: "Zeit", pauschale: "Pauschale" };

export const BASIS_LABEL: Record<RuleBasis, string> = {
  gesamt: "gesamter bestätigter Aufwand",
  ueberschreitung: "nur die Überschreitung",
};

export const STATUS_LABEL: Record<RuleStatus, string> = {
  bestaetigt: "Bestätigt",
  vorgeschlagen: "Zu prüfen",
  gesperrt: "Gesperrt",
};
