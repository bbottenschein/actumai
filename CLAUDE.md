# ActumAI – Projektregeln

Prototyp für Hausverwaltungen (WEG): findet erbrachte, laut Verwaltervertrag gesondert vergütbare
Leistungen, die noch nicht abgerechnet sind. Plan und Entscheidungen: `PLAN.md` – vor größeren
Änderungen lesen. Nur fiktive Daten.

@AGENTS.md

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind v4), gehostet auf Vercel. `cacheComponents` ist aus:
  alle Seiten hängen von Datenbank und Demo-Zugang ab und werden pro Request gerendert.
- Postgres (live: eigenes Supabase-Projekt) über Drizzle, **nur serverseitig** (`DATABASE_URL`).
  Kein Supabase-JS im Browser. Alle Tabellen mit RLS an und ohne Policies.
- Claude API für Regelvorschläge, Zuordnung und Zusammenfassung; Ausgaben immer mit Zod prüfen.

## Ordnerstruktur

- `src/app/` – nur Routing, dünne Seiten. `(app)/` = alles hinter dem Demo-Passwort.
- `src/features/<bereich>/` – Komponenten, Server Actions, Queries und reine Logik je Bereich.
- `src/lib/engine/` – Rechenlogik: rein, ohne DB und ohne KI, vollständig getestet.
- `src/lib/ai/`, `src/lib/import/`, `src/lib/db/`, `src/lib/auth/`, `src/lib/date.ts`.
- `drizzle/` – Migrationen: Schema in `src/lib/db/schema.ts` ändern, dann `npm run db:generate`.
  Eingespielte Migrationen nie bearbeiten.
- `fixtures/` – Beispieldaten aus dem Briefing.

## Regeln

- **Geld immer in Cent als Integer**, Mengen in Tausendsteln. Keine Kommazahlen für Beträge.
- **Die KI rechnet nie und schätzt nie Zeit.** Beträge entstehen nur in `src/lib/engine/`.
- Jede Server Action ruft zuerst `requireSession()` auf (der Proxy prüft nur vorab).
- Tagesgrenzen in Europe/Berlin über `src/lib/date.ts`, nie `toISOString().slice(0, 10)`.
- UI-Texte auf Deutsch, Beträge `de-DE` (`430,40 €`), Datum `03.11.2026`. Mobile tauglich.
- Farben nur über die Tokens in `src/app/globals.css`.
- Reine Logik mit Vitest-Tests neben der Datei (`*.test.ts`).

## Befehle

- `npm run dev` · `npm test` · `npm run typecheck` · `npm run lint` · `npm run build`
- `npm run db:generate` (Migration aus dem Schema) · `npm run db:migrate` (einspielen)
- `npm run seed` (Beispieldaten laden, ersetzt alles) · `npm run eval` (KI messen)
- Beispieldaten: `fixtures/beispieldaten.json` + `fixtures/activities/sonnenhof12.json`; geladen von
  `src/lib/seed/beispieldaten.ts` (auch per Knopf). Fund-Nummern und Startzustände wie in den Entwürfen.
