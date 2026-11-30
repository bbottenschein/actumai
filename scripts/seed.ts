// Lädt die Beispieldaten aus dem Briefing (wie der Knopf in den Einstellungen).
// Ersetzt alle Daten in DATABASE_URL.   npm run seed
import { loadBeispieldaten } from "@/lib/seed/beispieldaten";

loadBeispieldaten()
  .then(() => {
    console.log("Beispieldaten geladen: DonauHaus Verwaltung GmbH, 7 Mandate, Stichtag 29.11.2026.");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
