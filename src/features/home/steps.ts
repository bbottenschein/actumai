/** „Erste Schritte“ auf der Übersicht (PLAN.md › Bildschirme). */
export type Counts = {
  verwaltungName: string;
  staff: number;
  mandate: number;
  bestaetigteRegeln: number;
  aktivitaeten: number;
  zugeordnet: number;
  zeiteintraege: number;
  freigegeben: number;
  exporte: number;
};

export type Step = { nr: number; titel: string; text: string; href: string; done: boolean };

export function firstSteps(c: Counts): Step[] {
  return [
    {
      nr: 1,
      titel: "Verwaltung und Mitarbeitende",
      text: "Namen der Verwaltung und die Personen, die Zeiten erfassen und freigeben.",
      href: "/einstellungen",
      done: c.verwaltungName.trim() !== "" && c.staff > 0,
    },
    {
      nr: 2,
      titel: "Mandat anlegen",
      text: "Eine WEG mit Objekt-Nummer, Adresse und Einheiten.",
      href: "/vertraege",
      done: c.mandate > 0,
    },
    {
      nr: 3,
      titel: "Vertrag hochladen und Regeln bestätigen",
      text: "Die KI schlägt Regeln aus dem Verwaltervertrag vor, du bestätigst sie.",
      href: "/vertraege",
      done: c.bestaetigteRegeln > 0,
    },
    {
      nr: 4,
      titel: "E-Mails und Termine erfassen",
      text: "Per Formular oder als .eml-Datei in den Posteingang.",
      href: "/faelle/posteingang",
      done: c.aktivitaeten > 0,
    },
    {
      nr: 5,
      titel: "Posteingang zuordnen",
      text: "Die KI ordnet jede Aktivität einem Vorgang zu.",
      href: "/faelle/posteingang",
      done: c.zugeordnet > 0,
    },
    {
      nr: 6,
      titel: "Zeit eintragen",
      text: "Greift eine Stundenregel, trägt die Verwalterin ihre Zeit im Vorgang ein.",
      href: "/faelle",
      done: c.zeiteintraege > 0,
    },
    {
      nr: 7,
      titel: "Chance prüfen und freigeben",
      text: "Rechenweg, Klausel und Belege prüfen, dann freigeben.",
      href: "/chancen",
      done: c.freigegeben > 0,
    },
    {
      nr: 8,
      titel: "Exportieren",
      text: "CSV für die Buchhaltung herunterladen.",
      href: "/abrechnung",
      done: c.exporte > 0,
    },
  ];
}

/** Der erste noch offene Schritt (oder null, wenn alles erledigt ist). */
export function nextStep(steps: Step[]): Step | null {
  return steps.find((s) => !s.done) ?? null;
}
