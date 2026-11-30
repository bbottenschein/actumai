# ActumAI

Prototyp für Hausverwaltungen (WEG): ActumAI findet Leistungen, die eine Verwaltung **bereits
erbracht** hat, die laut **Verwaltervertrag gesondert vergütet** werden dürfen und die **noch nicht
abgerechnet** sind. Am Ende steht ein prüfbarer Abrechnungsvorschlag mit Rechenweg, Klausel und
Belegen; ein Mensch gibt frei, ActumAI exportiert eine CSV für die Buchhaltung.

Die KI macht genau zwei Dinge: **Regeln aus dem Vertrag vorschlagen** und **E-Mails, Anrufe und
Termine Vorgängen zuordnen**. Gerechnet wird regelbasiert – die KI rechnet nie und schätzt nie Zeit.

- Plan und alle Entscheidungen: [`PLAN.md`](PLAN.md) · Projektregeln: [`CLAUDE.md`](CLAUDE.md)
- **Nur fiktive Daten verwenden.**

## Demo in 5 Minuten

1. **Übersicht → „Beispieldaten laden“.** DonauHaus Verwaltung GmbH (fiktiv), 7 WEGs, Stichtag
   29.11.2026. Unter *Chancen* stehen sechs Fälle in verschiedenen Zuständen: neu, in Prüfung,
   wartet auf Zeit, freigegeben und „bereits berechnet“ (Lindenhof 5, Rechnung aus dem ERP).
2. **Verträge → Sonnenhof 12 → „Regeln vorschlagen“.** Die KI liest den Vertrag (11 Seiten, § 5 auf
   Seite 4) und schlägt vier Regeln vor; „sonstige Mehrarbeit nach Absprache“ bleibt **gesperrt**.
   § 5.3, 5.4 und 5.5 bestätigen – erst dann wirken sie.
3. **Fälle → Posteingang → „Posteingang zuordnen“.** 14 Aktivitäten: 13 landen im Wasserschaden,
   die Hausgeld-Rückfrage ist „anderer Vorgang“, das Beiratsprotokoll „bitte prüfen“.
4. **Leitungswasserschaden Keller (F-2611-048):** Zeitleiste ansehen, das Beiratsprotokoll
   bestätigen, **3,8 h** eintragen („Die Software schätzt keine Zeit“). Die Chance CH-4187 steht
   jetzt bei **430,40 €**.
5. **Chancen → CH-4187 → Prüfen:** Rechenweg, Klauseln, Belege, fünf Prüfschritte, Nachweis-Paket
   (Vorschau → drucken). **Freigeben.**
6. **Abrechnung:** CSV-Vorschau → **exportieren** (Export #12) → herunterladen. „Erneut exportieren“
   wird blockiert (Schutz vor Doppelversand). „Rechnung gestellt“ / „Bezahlt“ setzen.

Ohne Beispieldaten führt die Übersicht mit „Erste Schritte“ durch einen eigenen Durchlauf von Grund auf.

## Lokal starten

Voraussetzung: Node.js 22 und Postgres (z. B. `npx supabase start` oder ein lokales Postgres 16).

```bash
npm install
cp .env.example .env.local      # DATABASE_URL und DEMO_PASSWORD eintragen
npm run db:migrate              # Tabellen anlegen
npm run seed                    # optional: Beispieldaten laden
npm run dev
```

## Online (Supabase + Vercel)

1. **Supabase:** neues Projekt (Region Frankfurt). Unter *Connect* den **Transaction pooler**
   (Port 6543) kopieren und das Datenbank-Passwort einsetzen. Die Data API wird nicht genutzt;
   alle Tabellen haben Row Level Security ohne Policies.
2. **Vercel:** Projekt aus diesem Repo importieren und als Umgebungsvariablen setzen:
   `DATABASE_URL` (aus Schritt 1), `DEMO_PASSWORD` (lang und zufällig), optional
   `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `AI_DAILY_LIMIT`.
3. **Deploy.** Der Build (`npm run vercel-build`) spielt die Migrationen automatisch ein.
4. App öffnen, mit dem Demo-Passwort anmelden, ggf. „Beispieldaten laden“.

## KI

Ohne `ANTHROPIC_API_KEY` läuft die KI im **Mock-Modus**: Sie kennt nur den Beispielvertrag
(`fixtures/contracts/`, auch als PDF zum Ausprobieren) und ordnet mit einer festen Heuristik zu
(Schadennummer → Adresse → Stichwörter). Mit Schlüssel nutzt ActumAI `claude-sonnet-5-5`
(änderbar über `ANTHROPIC_MODEL`), höchstens `AI_DAILY_LIMIT` Aufrufe am Tag. Lehnt das Modell eine
Anfrage ab, springt serverseitig automatisch ein anderes ein. Jede KI-Antwort wird geprüft: Regeln
müssen ihre Klausel wörtlich zitieren, Zuordnungen dürfen nur bekannte WEGs und Vorgänge nennen.

## Messen (`npm run eval`)

```bash
npm run eval
```

- **Regel-Extraktion:** für jede `fixtures/expected_rules_*.json` (Feld `contract`: `.txt` oder
  `.pdf` unter `fixtures/`) – je Regel gefunden ja/nein, Typ, Satz/Betrag, Trigger, Basis,
  Kategorie, Status; am Ende „x von n Regeln korrekt, y Felder mussten korrigiert werden“.
  Für einen neuen Mustervertrag: Datei nach `fixtures/contracts/`, dazu eine
  `expected_rules_<name>.json` im selben Format.
- **Zuordnung:** die 14 Aktivitäten des Leitfalls gegen alle Mandate und Vorgänge der
  Beispieldaten – „x von 14 richtig zugeordnet“.

Mit `ANTHROPIC_API_KEY` gegen das echte Modell (Messläufe zählen nicht gegen das Tageslimit),
sonst als Selbsttest des Mock-Modus.

## Prüfen

```bash
npm test && npm run typecheck && npm run lint && npm run build
```

`npm run test:coverage` zeigt die Testabdeckung der Rechenlogik (`src/lib/engine/`).
