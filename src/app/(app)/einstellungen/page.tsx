import type { Metadata } from "next";
import { logout } from "@/features/auth/actions";
import { getSettings, listStaff } from "@/features/settings/queries";
import { aiDailyLimit, aiMode, aiModel } from "@/lib/ai/config";
import { ExampleDataButton } from "@/features/settings/example-data-button";
import { ResetForm } from "@/features/settings/reset-form";
import { AddStaffForm, StaffRow } from "@/features/settings/staff-forms";
import { VerwaltungForm } from "@/features/settings/verwaltung-form";
import { Card } from "@/features/ui/card";
import { PageHeader } from "@/features/ui/page-header";
import { button } from "@/features/ui/styles";
import { berlinDate, formatDate } from "@/lib/date";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function SettingsPage() {
  const [s, people] = await Promise.all([getSettings(), listStaff()]);
  const limit = aiDailyLimit();
  const usedToday = s.kiDatum === berlinDate() ? s.kiAufrufeHeute : 0;

  return (
    <>
      <PageHeader title="Einstellungen" />
      <div className="grid gap-6">
        <Card title="Verwaltung">
          <VerwaltungForm name={s.verwaltungName} />
        </Card>

        <Card title="Mitarbeitende" aside={`${people.length} ${people.length === 1 ? "Person" : "Personen"}`}>
          <p className="mb-4 text-sm text-muted">
            Wer Zeiten erfasst und Abrechnungen freigibt. Es gibt keinen echten Login – bei Zeit und
            Freigabe wählst du die Person aus.
          </p>
          {people.length > 0 && (
            <ul className="mb-5 divide-y divide-line border-y border-line">
              {people.map((p) => (
                <StaffRow key={p.id} person={p} />
              ))}
            </ul>
          )}
          <AddStaffForm />
        </Card>

        <Card title="KI">
          {aiMode() === "live" ? (
            <p className="text-sm">
              Claude ist eingerichtet ({aiModel()}). Heute genutzt: <strong>{usedToday}</strong> von {limit} Aufrufen.
            </p>
          ) : (
            <p className="text-sm text-muted">
              Kein API-Schlüssel hinterlegt – die KI läuft im Mock-Modus und kennt nur den Beispielvertrag.
              Regeln für eigene Verträge legst du dann von Hand an.
            </p>
          )}
        </Card>

        <Card title="Beispieldaten">
          <p className="mb-4 text-sm text-muted">
            Lädt das Szenario aus dem Briefing, um ActumAI vorzuführen: DonauHaus Verwaltung GmbH, 7 Mandate, der
            Leitfall „Leitungswasserschaden Keller“ in WEG Sonnenhof 12 und sechs weitere Fälle. Stichtag ist dann der
            29.11.2026. Ersetzt alle vorhandenen Daten.
          </p>
          <ExampleDataButton hatDaten={people.length > 0 || s.verwaltungName !== ""} />
          {s.beispieldaten && <p className="mt-3 text-sm text-muted">Beispieldaten sind geladen (Stichtag {formatDate(s.stichtag ?? "")}).</p>}
        </Card>

        <Card title="Alles löschen" className="border-danger/30">
          <p className="mb-4 text-sm text-muted">
            Löscht alle Mandate, Verträge, Vorgänge, Aktivitäten, Abrechnungen, Mitarbeitenden und
            Einstellungen. ActumAI ist danach wieder leer. Das lässt sich nicht rückgängig machen.
          </p>
          <ResetForm />
        </Card>

        <form action={logout}>
          <button type="submit" className={button.secondary}>
            Abmelden
          </button>
        </form>
      </div>
    </>
  );
}
