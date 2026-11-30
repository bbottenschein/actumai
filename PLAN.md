# ActumAI – Plan für den Prototyp

Grundlage: Briefing `CLAUDE_CODE_PROMPT.md` (dort noch „MarginAI“), die Entwürfe 00a–06 und die
Entscheidungen aus der Fragerunde (Abschnitt 2). **Erst nach OK wird Code geschrieben.**

---

## 1. Kurz gesagt

Klickbarer Prototyp mit fiktiven Daten (DonauHaus Verwaltung GmbH). Er findet erbrachte, laut
Verwaltervertrag gesondert vergütbare Leistungen, die noch nicht abgerechnet sind. Die KI macht
genau zwei Dinge: **Regeln aus dem Vertrag vorschlagen** und **Aktivitäten Fällen zuordnen**.
Gerechnet wird deterministisch in TypeScript; ein Mensch bestätigt Regeln, trägt Zeit ein und gibt frei.

Leitfall: Leitungswasserschaden WEG Sonnenhof 12 → **CH-4187, 430,40 € netto**.

---

## 2. Entscheidungen (zusätzlich zum Briefing)

| # | Thema | Entscheidung |
|---|---|---|
| E1 | Name | **ActumAI** statt MarginAI (Logo, Titel, Texte, Nachweis-Paket). |
| E2 | Hosting | **Online**: Vercel + eigenes Supabase-Projekt (Postgres statt SQLite). Ein gemeinsames Demo-Passwort, Knopf „Demo zurücksetzen“. Online immer `LLM_MODE=mock`; `live` nur lokal. |
| E3 | Beirat § 5.5 | Höchstens **eine** Beiratsposition je Fall. Ortstermin § 5.4: eine Position je Termin. |
| E4 | Ortstermin „außerhalb Regelbetreuung“ | Kalendertermin mit `durchgefuehrt: true` zählt, außer er trägt `regelbetreuung: true`. |
| E5 | Nachträge | Kommt nach Freigabe/Export eine neue qualifizierende Aktivität dazu, entsteht ein **neuer Fund** nur mit der neuen Position. Der Abgleich „schon abgerechnet“ läuft **je Position** und berücksichtigt ERP-Rechnungen **und** eigene Exporte. |
| E6 | Zeit fehlt | Fund `wartet` (`zeit_fehlt`), Pauschalen bleiben drin. Anzeige „134,00 € + Zeit offen“. Freigabe erst, wenn alles vollständig ist. |
| E7 | „bitte prüfen“ | Sperrt die Freigabe (Prüfschritt 3 offen), bis die Zuordnung per Klick bestätigt ist (→ `sicher`). |
| E8 | Zeiteingabe | Ein Zeiteintrag je Person und Fall, Speichern ersetzt ihn. Schnellknöpfe setzen den Wert. Person fest „M. Huber“, Datum wählbar (Vorgabe: letzter Aktivitätstag des Falls). |
| E9 | Vertrag nicht gültig | Fund entsteht trotzdem, betroffene Aktivität markiert, Prüfschritt 2 rot, Freigabe gesperrt. Maßgeblich ist das **Datum der Aktivitäten** (bei der Zeitregel: aller Aktivitäten des Falls). |
| E10 | Regel bearbeiten | Fällt auf „Zu prüfen“ zurück, `version` +1, wirkt erst nach erneutem Bestätigen. Bei Freigabe wird ein Abbild der Regeln gespeichert. |
| E11 | Fallakte | Zeitleiste: alle Aktivitäten des Mandats von Fallbeginn bis 14 Tage danach (fremde ausgegraut). Aufeinanderfolgende E-Mails mit gleicher Zuordnung gebündelt („+6 weitere“), aufklappbar. |
| E12 | Neuberechnung | Automatisch nach jeder Änderung (Regel, Zeit, Zuordnung). Freigegebene/exportierte Funde sind eingefroren. |
| E13 | KI-Zuordnung | Knopf **„Posteingang zuordnen“** (Seite Fälle). Die 14 Sonnenhof-Aktivitäten starten unzugeordnet; die übrigen Seed-Fälle sind vorab zugeordnet. Die KI legt keine Vorgänge an („passt zu keinem Vorgang“). |
| E14 | Kennzahlen Chancen | Offen = neu + in Prüfung + wartet; Vorgeschlagen netto = deren Summe (bekannte Beträge); Fehlender Nachweis = Anzahl `wartet`; Diesen Monat freigegeben = Summe der Freigaben im November 2026. |
| E15 | Status „in_pruefung“ | Beim ersten Öffnen der Prüfungsseite. |
| E16 | Stunden | Bis zu 2 Nachkommastellen (3,8 h · 3,82 h). Betrag immer aus exakten Minuten; Nachweis-Paket zeigt zusätzlich Minuten. |
| E17 | CSV | `Mandat;Vorgang;Position;Menge;Satz;Betrag;Referenz`, Mandat als `1048 Sonnenhof 12`, Beträge `296,40` (ohne €), Semikolon, UTF-8 mit BOM. |
| E18 | Demo-Datum | Fest **29.11.2026** (`DEMO_TODAY`). Freigaben/Exporte bekommen dieses Datum mit echter Uhrzeit – sonst stimmen „diesen Monat“ und Quartal IV/2026 nicht. |
| E19 | Zeit nach Export | Ist die Zeitposition eines Falls exportiert, ist die Zeiteingabe gesperrt (Hinweis „bereits abgerechnet mit Export #…“). Korrekturen danach sind nicht Teil des Prototyps. |

---

## 3. Tech-Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind v4, wie NinAI/FormPeak. Vor dem Code die
  Doku in `node_modules/next/dist/docs/` lesen.
- **Postgres** über **Drizzle ORM** (`postgres`-Treiber), nur serverseitig. Lokal: `npx supabase start`
  (Docker). Live: eigenes Supabase-Projekt (Session Pooler, `DATABASE_URL`).
  Kein Supabase-Auth, kein Supabase-JS im Browser. Alle Tabellen mit RLS **an und ohne Policies**,
  damit die öffentliche Data-API nichts liefert; die App greift direkt per Postgres zu.
- **Anthropic SDK** (`ANTHROPIC_MODEL`, Standard `claude-sonnet-5-5`), Ausgaben mit **Zod** geprüft.
- **Vitest** für Engine, Mock-KI und Formatierung.
- Schrift Inter (next/font). Farben: Navigation `#142a3e`, Fläche `#f7f9fa`, Karten weiß,
  Akzent `#0f7c72`, Warnung `#b45309`.

Umgebungsvariablen (`.env.example`):

```
DATABASE_URL=postgresql://…           # lokal: von `supabase start`
DEMO_PASSWORD=…                        # Zugang zur Demo
LLM_MODE=mock                          # mock | live (live nur lokal)
ANTHROPIC_API_KEY=                     # nur für live
ANTHROPIC_MODEL=claude-sonnet-5-5
```

Skripte: `npm run dev` · `npm run seed` (Datenbank leeren und neu befüllen) · `npm test` ·
`npm run eval` · `npm run db:migrate` · `npm run typecheck` / `lint` / `build`.

---

## 4. Ordnerstruktur

```
actumai/
├─ PLAN.md · README.md · CLAUDE.md · .env.example
├─ drizzle/                      # SQL-Migrationen (generiert, nie nachträglich ändern)
├─ fixtures/
│  ├─ contracts/sonnenhof12_v2.txt (+ vereinfachte Verträge der 6 übrigen WEGs)
│  ├─ expected_rules_sonnenhof12.json
│  ├─ expected_assignments_sonnenhof12.json   # Soll-Zuordnung der 14 Aktivitäten (für eval)
│  ├─ activities/                             # Leitfall + weitere Fälle (Texte 3–6 Sätze)
│  ├─ ai/                                     # feste Mock-Antworten (Zusammenfassungen)
│  └─ erp/invoice_lines.csv
├─ scripts/
│  ├─ seed.ts                    # leert und befüllt die DB (auch vom Reset-Knopf genutzt)
│  └─ eval.ts                    # Messung nach Abschnitt 11 des Briefings
└─ src/
   ├─ app/                       # nur Routing, dünne Seiten
   │  ├─ login/                  # Demo-Passwort
   │  ├─ (app)/                  # Layout mit linker Navigation
   │  │  ├─ page.tsx             # Übersicht (Platzhalter mit Demo-Pfad)
   │  │  ├─ chancen/ · chancen/[findingId]/ · chancen/[findingId]/nachweis/
   │  │  ├─ faelle/ · faelle/[caseId]/
   │  │  ├─ vertraege/ · vertraege/[mandateId]/
   │  │  ├─ abrechnung/
   │  │  └─ einstellungen/       # Platzhalter + „Demo zurücksetzen“
   │  └─ api/export/[exportId]/  # CSV-Download
   ├─ features/<modul>/          # Komponenten, Server Actions, Queries je Bildschirm
   │  (chancen, faelle, vertraege, abrechnung, nachweis, shell, ui)
   ├─ lib/
   │  ├─ engine/                 # reine Rechenlogik, ohne DB und ohne KI
   │  │  └─ __tests__/           # die 12 Tests aus dem Briefing + E3–E9
   │  ├─ ai/                     # rules.ts (6.1), assign.ts (6.2), summary.ts (6.3), mock/, schemas
   │  ├─ db/                     # Drizzle-Schema, Client
   │  ├─ format.ts               # Geld (Cent → „430,40 €“), Datum, Stunden
   │  └─ clock.ts                # DEMO_TODAY
   └─ proxy.ts                   # Passwortschutz (Cookie)
```

---

## 5. Datenbank (Postgres, Geld immer in Cent als Integer)

Wie Briefing Abschnitt 4, mit diesen Ergänzungen (fett):

| Tabelle | Felder |
|---|---|
| `mandate` | id, weg_name, objekt_id, adresse, aliase (jsonb), einheiten, grundhonorar_cent |
| `contracts` | id, mandate_id, version, gueltig_von, gueltig_bis, dateiname, volltext, status (`hochgeladen` \| `geprueft`) |
| `rules` | id, contract_id, rule_key, bezeichnung, typ (`zeit` \| `pauschale`), trigger_min, basis, satz_cent, betrag_cent, bedingung_text, kategorie, quelle_klausel_text, quelle_seite, status (`vorgeschlagen` \| `bestaetigt` \| `gesperrt`), **sperrgrund**, **version**, bestaetigt_von, bestaetigt_am |
| `cases` | id (`F-2611-048`), mandate_id, titel, kategorie, eroeffnet_am, verantwortlich, zusammenfassung, **schluesselwoerter (jsonb)**, **schadennummern (jsonb)** |
| `activities` | id, quelle, zeitpunkt, absender, **empfaenger**, betreff, text, mandate_id, case_id, zuordnung_grund, zuordnung_sicherheit (`sicher` \| `pruefen` \| `anderer_vorgang` \| **`offen`**), **zuordnung_von** (`ki` \| `mensch`), flags (jsonb: `durchgefuehrt`, `regelbetreuung`, `beirat_ausserordentlich`) |
| `time_entries` | id, case_id, person, minuten, kategorie, notiz, erfasst_am · **eindeutig je (case_id, person)** |
| `findings` | id (`CH-4187`), case_id, status, wartegrund, summe_cent, pruefschritte (jsonb), freigegeben_von, freigegeben_am, regel_versionen (jsonb, Abbild der Regeln), verwurfsgrund, **geoeffnet_am**, **rechnung_gestellt_am**, **bezahlt_am** |
| `finding_positions` | id, finding_id, referenz (`CH-4187-1`), rule_id, bezeichnung, **grundlage**, menge, einheit, satz_cent, betrag_cent, **minuten**, **activity_id** (bei Pauschalen), export_id |
| `invoice_lines` | id, mandate_id, rechnungsnr, datum, case_ref, rule_key, betrag_cent, status |
| `exports` | id (fortlaufend, Demo startet bei **#12**), erstellt_am, datei_csv |

Fund-Nummern: Seed-Fälle haben feste Nummern (Schloßanger **CH-4192** wie im Entwurf);
neu entstehende Funde bekommen die nächste freie Nummer ab **CH-4187**, sodass der Leitfall
im Demo-Pfad immer CH-4187 heißt.

---

## 6. Rechenlogik (`src/lib/engine`, rein und vollständig getestet)

Eingabe: Fall, Aktivitäten, Zeiteinträge, Regeln mit Vertrag, ERP-Zeilen, bereits exportierte
bzw. freigegebene Positionen. Ausgabe: Positionen, Status, Wartegrund, Prüfschritte.

1. **Gültige Regeln:** nur `bestaetigt`, nur aus dem Vertrag, der am Aktivitätsdatum gilt; `gesperrt` nie.
2. **Zeitregel:** Summe der Minuten mit passender Kategorie. Kein Eintrag → `wartet`/`zeit_fehlt`.
   ≤ Schwelle → keine Position. Sonst `gesamt` bzw. `ueberschreitung`,
   `betrag = round_half_up(minuten × satz_cent / 60)` mit reiner Ganzzahl-Rechnung.
3. **Pauschalen:** Ortstermin je Kalendertermin (`durchgefuehrt` und nicht `regelbetreuung`),
   Beirat höchstens einmal je Fall (E3). `anderer_vorgang` und `offen` zählen nicht; `pruefen`
   zählt, sperrt aber die Freigabe (E7).
4. **Schon abgerechnet (E5):** je Position gegen ERP (`case_ref` + `rule_key`) und eigene
   Exporte/Freigaben. Bleibt für einen Fall nichts Neues übrig → `verworfen` mit
   „bereits berechnet (Rechnung R-…)“.
5. **Prüfschritte (5.6):** WEG eindeutig · Vertrag gültig (Version) · Leistung belegt (Quellen,
   Termin durchgeführt, keine offenen „bitte prüfen“) · Zeit bestätigt bzw. „nicht nötig“ ·
   nicht abgerechnet (Stand ERP-Export 28.11.2026). Freigabe nur, wenn alle bestanden.
6. **Freigabe/Export:** Freigabe speichert Person, Zeit, Regelabbild. Export nur für freigegebene,
   nicht exportierte Positionen; erneuter Export einer Position → Fehler mit Verweis auf den ersten Export.

Tests: alle 12 aus dem Briefing plus Beirat einmal je Fall (E3), Regelbetreuung (E4), Nachtrag
nach Export (E5), „bitte prüfen“ sperrt (E7), Formatierung (Geld, Stunden, CSV).

---

## 7. KI (`src/lib/ai`, jeweils Mock und Live)

- **6.1 Regeln vorschlagen:** Prompt nach Briefing, Ausgabe per Zod geprüft. Ungültige Antwort
  → Fehlermeldung, nichts wird übernommen. Mock = `expected_rules_sonnenhof12.json`.
  Vorschläge ersetzen nur Regeln mit Status `vorgeschlagen`; bestätigte bleiben.
- **6.2 Zuordnen:** je Aktivität `mandate_id`, `case_id`, Grund, Sicherheit. Mock-Heuristik:
  Schadennummer → Adresse/Alias → Schlüsselwörter; „Hausgeld“ → `anderer_vorgang`. Die Texte
  der Seed-Aktivitäten sind so geschrieben, dass die Heuristik 14/14 trifft.
- **6.3 Zusammenfassung:** Mock = fester Text; Live = 2–3 Sätze.
- Online (Vercel) erzwingt `mock`, auch wenn `LLM_MODE=live` gesetzt wäre.

---

## 8. Bildschirme (Entwürfe 01–05)

| Route | Inhalt |
|---|---|
| `/login` | Ein Feld für das Demo-Passwort. |
| `/` Übersicht | Platzhalter: kurze Erklärung und der 5-Minuten-Demo-Pfad als Liste mit Links. |
| `/vertraege` | Tabelle der 7 Mandate mit Vertragsversion und Anzahl bestätigter Regeln. |
| `/vertraege/[mandateId]` | Entwurf 01: Vertragstext mit markierten Klauseln, Regelkarten, „Regeln vorschlagen“, Bestätigen/Bearbeiten (inline). |
| `/faelle` | Tabelle der Fälle; oben „Posteingang: 14 neue Aktivitäten · **Zuordnen**“ (E13). |
| `/faelle/[caseId]` | Entwurf 02: Zeitleiste mit Chips und Dropdown, „Zuordnung bestätigen“, Zusammenfassung, Zeit-Eingabe (nur mit bestätigter Zeitregel), Status. |
| `/chancen` | Entwurf 03: Kennzahlen (E14), Filter Status/WEG, Tabelle, Aktionen (Prüfen, Zeit anfragen → Toast, Details). |
| `/chancen/[findingId]` | Entwurf 04: Abrechnungsvorschlag, Prüfschritte, Vertragsbezug, Belege (aufklappbar), Nachweis-Paket; Freigeben / Korrigieren (→ Zeit in der Fallakte) / Verwerfen (mit Grund). |
| `/chancen/[findingId]/nachweis` | Druckbare HTML-Seite mit Rechenweg, Klauseln, Belegliste. |
| `/abrechnung` | Entwurf 05: Statusleiste je Fund (Rechnung gestellt/Bezahlt manuell setzbar), CSV-Vorschau + Download, Quartalsbalken IV/2026, Hinweis Doppelversand. „Nachweis-Pakete“ öffnet die HTML-Nachweise. |
| `/einstellungen` | Platzhalter + „Demo zurücksetzen“. |

---

## 9. Seed-Daten

Exakt Briefing Abschnitt 8, plus:
- Die 13 Sonnenhof-Aktivitäten und die Hausgeld-Mail starten **unzugeordnet** (E13); Fall
  F-2611-048 existiert schon (aus dem Ticket-Export), ohne Aktivitäten.
- Sonnenhof-Vertrag startet `hochgeladen` ohne Regeln; die übrigen sechs mit bestätigten Regeln.
- Ortstermin 04.11. Sonnenhof: `durchgefuehrt: true`, `regelbetreuung: false`.
- Seed-Fälle und erwartete Startzustände: Parkterrassen 285,00 € in Prüfung · Schloßanger
  F-2611-052 / CH-4192 162,50 € freigegeben · Donauufer und Inselblick wartet (Zeit fehlt) ·
  Stadtgarten 49,00 € neu · Lindenhof F-2610-031 verworfen (bereits berechnet, R-2026-0912).

---

## 10. Meilensteine

Nach jedem Meilenstein: `npm test`, `typecheck`, `lint`, kurze Zusammenfassung (3–5 Sätze), Commit.

| | Inhalt | Ergebnis |
|---|---|---|
| **M1** | Projekt, Drizzle-Schema + Migration, lokale DB, `fixtures/`, `npm run seed` | Seed läuft, alle Daten aus Abschnitt 9 in der DB |
| **M2** | Rechenlogik + alle Tests | 12 + 5 Tests grün, Leitfall = 43.040 Cent |
| **M3** | KI 6.1 (Mock/Live) + Verträge-Seiten | Regeln vorschlagen, bestätigen, bearbeiten |
| **M4** | KI 6.2/6.3 + Fälle-Seiten mit Posteingang und Zeit-Eingabe | 3,8 h ergibt CH-4187 mit 430,40 € |
| **M5** | Chancen-Inbox, Prüfung, Nachweis-Seite | Freigabe mit allen Prüfschritten |
| **M6** | Abrechnung, CSV-Export, Doppelversand-Schutz | zweiter Export wird blockiert |
| **M7** | `npm run eval`, README mit Demo-Pfad, Passwortschutz, „Demo zurücksetzen“ | Definition of Done lokal erfüllt |
| **M8** | Online: Anleitung für Supabase-Projekt + Vercel, `DATABASE_URL`/`DEMO_PASSWORD` setzen | Demo-Link funktioniert |

**Definition of Done** (Briefing, angepasst an E7/E13): Verträge → Sonnenhof 12 → „Regeln
vorschlagen“ → 5.3, 5.4, 5.5 bestätigen → Fälle → „Posteingang zuordnen“ → F-2611-048 →
Beiratsprotokoll „Zuordnung bestätigen“ → 3,8 h speichern → Chancen → CH-4187 prüfen →
430,40 € freigeben → Abrechnung → CSV herunterladen → zweiter Export wird blockiert.

---

## 11. Nicht im Prototyp

Login/Rollen/Mandanten (nur ein Demo-Passwort), echte Postfach-/ERP-Anbindung, Dashboard mit
Trends, automatischer Rechnungsversand, Zahlungsabgleich, Zeitschätzung durch KI, echtes PDF
(HTML-Druckansicht genügt), Upload neuer Verträge, Regeltyp „Prozent“.
