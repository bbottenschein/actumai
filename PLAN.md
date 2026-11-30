# ActumAI – Plan für den Prototyp

Grundlage: Briefing `CLAUDE_CODE_PROMPT.md` (dort noch „MarginAI“), die Entwürfe 00a–06 und die
Entscheidungen aus den Fragerunden (Abschnitt 2). **Erst nach OK wird Code geschrieben.**

---

## 1. Kurz gesagt

ActumAI findet erbrachte, laut Verwaltervertrag gesondert vergütbare Leistungen, die noch nicht
abgerechnet sind. Die KI macht genau zwei Dinge: **Regeln aus dem Vertrag vorschlagen** und
**Aktivitäten Vorgängen zuordnen** (plus eine kurze Zusammenfassung). Gerechnet wird
deterministisch in TypeScript; ein Mensch bestätigt Regeln, trägt Zeit ein und gibt frei.

**Die App startet leer.** Man legt selbst an, was eine Hausverwaltung hätte – Verwaltung,
Mitarbeitende, Mandate, Verträge, Vorgänge, E-Mails/Termine, ERP-Rechnungen – und erlebt so den
Ablauf von Anfang an. Auf Knopfdruck lassen sich die **Beispieldaten aus dem Briefing** laden
(Leitfall Sonnenhof 12 → CH-4187, 430,40 € netto), um ActumAI einer Hausverwaltung vorzuführen.

Es werden **nur fiktive Daten** verwendet – keine echten Verträge, E-Mails oder Personendaten
hochladen (Hinweis auch in der App).

---

## 2. Entscheidungen (zusätzlich zum Briefing)

### Daten und Betrieb

| # | Thema | Entscheidung |
|---|---|---|
| E1 | Name | **ActumAI** statt MarginAI (Logo, Titel, Texte, Nachweis-Paket). |
| E2 | Hosting | **Online**: Vercel + eigenes Supabase-Projekt (Postgres). Zugang über ein gemeinsames Demo-Passwort. |
| E3 | Start | **Leer.** Unter Einstellungen: „Beispieldaten laden“ (Briefing Abschnitt 8) und „Alles löschen“. |
| E4 | KI | **Echte Claude-KI auch online**, hinter dem Passwort, mit Tageslimit (`AI_DAILY_LIMIT`, Standard 50 KI-Aufrufe). Ohne API-Key: Mock (kennt nur den Beispielvertrag, sonst Hinweis „KI nicht eingerichtet – Regeln von Hand anlegen“). |
| E5 | Verträge | **PDF hochladen** (höchstens 4 MB, mit Textebene) **oder Text einfügen**. Gespeichert wird der Text je Seite; Claude bekommt ihn mit Seitenmarken und nennt so die Seite jeder Klausel. Das PDF selbst wird nicht gespeichert, reine Scans werden mit Hinweis abgelehnt. Regeln können zusätzlich **von Hand** angelegt werden. |
| E6 | Aktivitäten | **Formular** (Quelle, Zeitpunkt, Absender, Empfänger, Betreff, Text, Merkmale) und **.eml-Upload** (Outlook/Gmail „als Datei speichern“, mehrere auf einmal). Alles landet im **Posteingang**. |
| E7 | Vorgänge | Von Hand anlegen **oder** die KI schlägt beim Zuordnen einen neuen Vorgang vor (Titel, Kategorie); er entsteht erst mit Klick auf „Anlegen“. |
| E8 | ERP-Rechnungen | **CSV-Import** (Format aus Briefing 8.5) und Formular für einzelne Rechnungen. |
| E9 | Personen | **Mitarbeiterliste** unter Einstellungen (z. B. M. Huber, S. Kraus). Bei Zeit, Freigabe und Vorgang wählt man per Auswahlfeld. Kein echter Login. |
| E10 | Datum | **Echtes heutiges Datum.** Nur wenn Beispieldaten geladen sind, gilt der Stichtag 29.11.2026 (passend zu den Entwürfen); „Alles löschen“ hebt ihn auf. |
| E11 | Fund-Nummern | Fortlaufend (CH-1001, CH-1002 …). Mit Beispieldaten: feste Nummern wie in den Entwürfen (Leitfall CH-4187, Schloßanger CH-4192). |

### Fachlogik

| # | Thema | Entscheidung |
|---|---|---|
| F1 | Beirat § 5.5 | Höchstens **eine** Beiratsposition je Vorgang. Ortstermin § 5.4: eine Position je Termin. |
| F2 | Ortstermin „außerhalb Regelbetreuung“ | Kalendertermin mit Merkmal `durchgeführt` zählt, außer er trägt das Merkmal `Regelbetreuung`. |
| F3 | Nachträge | Neue qualifizierende Aktivität nach Freigabe/Export → **neuer Fund** nur mit der neuen Position. „Schon abgerechnet“ wird **je Position** geprüft, gegen ERP-Rechnungen **und** eigene Exporte. |
| F4 | Zeit fehlt | Fund `wartet` (`zeit_fehlt`), Pauschalen bleiben drin. Anzeige „134,00 € + Zeit offen“. Freigabe erst, wenn alles vollständig ist. |
| F5 | „bitte prüfen“ | Sperrt die Freigabe, bis die Zuordnung per Klick bestätigt ist (→ `sicher`). |
| F6 | Zeiteingabe | Ein Eintrag je Person und Vorgang, Speichern ersetzt ihn. Schnellknöpfe setzen den Wert. Person und Datum wählbar. |
| F7 | Vertrag nicht gültig | Fund entsteht trotzdem, betroffene Aktivität markiert, Prüfschritt 2 rot, Freigabe gesperrt. Maßgeblich ist das Datum der Aktivitäten. |
| F8 | Regel bearbeiten | Zurück auf „Zu prüfen“, Version +1, wirkt erst nach erneutem Bestätigen. Eine bearbeitete Regel gilt als von Hand gepflegt: „Regeln erneut vorschlagen“ überschreibt sie nicht. KI-Vorschläge müssen ihre Klausel wörtlich zitieren, sonst werden sie verworfen. Bei Freigabe wird ein Abbild der Regeln gespeichert. |
| F9 | Fallakte | Zeitleiste: alle Aktivitäten des Mandats von Fallbeginn bis 14 Tage danach (fremde ausgegraut); aufeinanderfolgende E-Mails mit gleicher Zuordnung gebündelt, aufklappbar. |
| F10 | Neuberechnung | Automatisch nach jeder Änderung. Freigegebene/exportierte Funde sind eingefroren. |
| F11 | Zeit nach Export | Ist die Zeitposition eines Vorgangs exportiert, ist die Zeiteingabe gesperrt (Hinweis auf den Export). |
| F12 | Kennzahlen Chancen | Offen = neu + in Prüfung + wartet; Vorgeschlagen netto = deren bekannte Beträge; Fehlender Nachweis = Anzahl `wartet`; Diesen Monat freigegeben = Summe der Freigaben im laufenden Monat. |
| F13 | Status „in Prüfung“ | Beim ersten Öffnen der Prüfungsseite. |
| F14 | Stunden | Bis zu 2 Nachkommastellen (3,8 h · 3,82 h); Betrag immer aus exakten Minuten. |
| F15 | CSV-Export | `Mandat;Vorgang;Position;Menge;Satz;Betrag;Referenz`, Mandat als `1048 Sonnenhof 12`, Beträge `296,40`, Semikolon, UTF-8 mit BOM. |

---

## 3. Tech-Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind v4, wie NinAI/FormPeak.
- **Postgres** über **Drizzle ORM**, nur serverseitig. Lokal `npx supabase start`, live eigenes
  Supabase-Projekt (`DATABASE_URL`, Session Pooler). Kein Supabase-JS im Browser; alle Tabellen
  mit RLS **an und ohne Policies**, damit die öffentliche Data-API nichts liefert.
- **Anthropic SDK** (`ANTHROPIC_MODEL`, Standard `claude-sonnet-5-5`), PDFs als Dokument an Claude,
  Ausgaben mit **Zod** geprüft (ungültig → Fehlermeldung, nichts wird übernommen).
- PDF-Text für die Anzeige: `unpdf` (seitenweise). E-Mails: `postal-mime` für .eml.
- **Vitest** für Rechenlogik, Importe (CSV, .eml), Mock-KI und Formatierung.
- Schrift Inter. Farben: Navigation `#142a3e`, Fläche `#f7f9fa`, Karten weiß, Akzent `#0f7c72`,
  Warnung `#b45309`.

Umgebungsvariablen (`.env.example`): `DATABASE_URL`, `DEMO_PASSWORD`, `ANTHROPIC_API_KEY`
(optional), `ANTHROPIC_MODEL`, `AI_DAILY_LIMIT`.

Skripte: `npm run dev` · `npm test` · `npm run eval` · `npm run db:migrate` · `npm run seed`
(lädt die Beispieldaten, wie der Knopf) · `typecheck` / `lint` / `build`.

---

## 4. Ordnerstruktur

```
actumai/
├─ PLAN.md · README.md · CLAUDE.md · .env.example
├─ drizzle/                       # SQL-Migrationen (nie nachträglich ändern)
├─ fixtures/                      # Beispieldaten aus dem Briefing
│  ├─ contracts/sonnenhof12_v2.txt (+ vereinfachte Verträge der 6 übrigen WEGs)
│  ├─ expected_rules_sonnenhof12.json · expected_assignments_sonnenhof12.json
│  ├─ activities/ · ai/ · erp/invoice_lines.csv
├─ scripts/  seed.ts · eval.ts
└─ src/
   ├─ app/                        # nur Routing, dünne Seiten
   │  ├─ login/
   │  └─ (app)/                   # Layout mit linker Navigation
   │     ├─ page.tsx              # Übersicht: „Erste Schritte“
   │     ├─ chancen/ · chancen/[findingId]/ · chancen/[findingId]/nachweis/
   │     ├─ faelle/ · faelle/posteingang/ · faelle/[caseId]/
   │     ├─ vertraege/ · vertraege/[mandateId]/
   │     ├─ abrechnung/ · abrechnung/rechnungen/
   │     └─ einstellungen/
   ├─ features/<modul>/           # Komponenten, Server Actions, Queries je Bereich
   ├─ lib/
   │  ├─ engine/ (+ __tests__)    # reine Rechenlogik, ohne DB und ohne KI
   │  ├─ ai/                      # rules.ts · assign.ts · summary.ts · mock/ · schemas · limit.ts
   │  ├─ import/                  # eml.ts · erp-csv.ts · pdf.ts (je mit Tests)
   │  ├─ db/ · format.ts · clock.ts
   └─ proxy.ts                    # Passwortschutz
```

---

## 5. Datenbank (Postgres, Geld immer in Cent als Integer)

| Tabelle | Felder |
|---|---|
| `settings` | verwaltung_name, stichtag (nur mit Beispieldaten), naechste_fund_nr, ki_aufrufe_heute, ki_datum |
| `staff` | id, name, rolle (z. B. Objektbetreuung, Buchhaltung) |
| `mandate` | id, weg_name, objekt_id, adresse, aliase (jsonb), einheiten, grundhonorar_cent, verantwortlich (staff) |
| `contracts` | id, mandate_id, version, gueltig_von, gueltig_bis, dateiname, volltext, seiten (jsonb: Text je Seite), status (`hochgeladen` \| `geprueft`) |
| `rules` | id, contract_id, rule_key, bezeichnung, typ (`zeit` \| `pauschale`), trigger_min, basis, satz_cent, betrag_cent, bedingung_text, kategorie, quelle_klausel_text, quelle_seite, status (`vorgeschlagen` \| `bestaetigt` \| `gesperrt`), sperrgrund, herkunft (`ki` \| `hand`), version, bestaetigt_von, bestaetigt_am |
| `cases` | id (`F-2611-048`), mandate_id, titel, kategorie, eroeffnet_am, verantwortlich, zusammenfassung, schluesselwoerter (jsonb), schadennummern (jsonb), herkunft (`hand` \| `ki_vorschlag`) |
| `activities` | id, quelle, zeitpunkt, absender, empfaenger, betreff, text, mandate_id, case_id, zuordnung_grund, zuordnung_sicherheit (`offen` \| `sicher` \| `pruefen` \| `anderer_vorgang`), zuordnung_von (`ki` \| `mensch`), vorschlag_neuer_vorgang (jsonb), flags (jsonb: durchgefuehrt, regelbetreuung, beirat_ausserordentlich), import (`formular` \| `eml` \| `beispiel`) |
| `time_entries` | id, case_id, person, minuten, kategorie, notiz, erfasst_am · eindeutig je (case_id, person) |
| `findings` | id (`CH-…`), case_id, status, wartegrund, summe_cent, pruefschritte (jsonb), freigegeben_von, freigegeben_am, regel_versionen (jsonb), verwurfsgrund, geoeffnet_am, rechnung_gestellt_am, bezahlt_am |
| `finding_positions` | id, finding_id, referenz (`CH-4187-1`), rule_id, bezeichnung, grundlage, menge, einheit, satz_cent, betrag_cent, minuten, activity_id, export_id |
| `invoice_lines` | id, mandate_id, rechnungsnr, datum, case_ref, rule_key, betrag_cent, status, quelle (`csv` \| `formular`) |
| `exports` | id (fortlaufend; mit Beispieldaten ab #12), erstellt_am, datei_csv |

---

## 6. Rechenlogik (`src/lib/engine`, rein und vollständig getestet)

1. **Gültige Regeln:** nur `bestaetigt`, nur aus dem Vertrag, der am Aktivitätsdatum gilt; `gesperrt` nie.
2. **Zeitregel:** Summe der Minuten passender Kategorie. Kein Eintrag → `wartet`/`zeit_fehlt`.
   ≤ Schwelle → keine Position. Sonst `gesamt` bzw. `ueberschreitung`,
   `betrag = round_half_up(minuten × satz_cent / 60)`, reine Ganzzahl-Rechnung.
3. **Pauschalen:** Ortstermin je Termin (F2), Beirat höchstens einmal je Vorgang (F1).
   `anderer_vorgang` und `offen` zählen nicht; `pruefen` zählt, sperrt aber die Freigabe (F5).
4. **Schon abgerechnet (F3):** je Position gegen ERP (`case_ref` + `rule_key`) und eigene
   Exporte/Freigaben. Nichts Neues übrig → `verworfen` mit „bereits berechnet (Rechnung R-…)“.
5. **Prüfschritte:** WEG eindeutig · Vertrag gültig (Version) · Leistung belegt · Zeit bestätigt
   bzw. „nicht nötig“ · nicht abgerechnet (Stand letzter ERP-Import). Freigabe nur, wenn alle bestanden.
6. **Freigabe/Export:** Freigabe speichert Person, Zeit, Regelabbild. Erneuter Export einer
   Position → Fehler mit Verweis auf den ersten Export.

Tests: alle 12 aus dem Briefing plus F1, F2, F3, F5 und Formatierung (Geld, Stunden, CSV).

---

## 7. KI (`src/lib/ai`)

- **Regeln vorschlagen:** Eingabe PDF oder Text, Prompt nach Briefing 6.1 (nur feste Sätze und
  klare Bedingungen; weiche Klauseln `gesperrt` mit Begründung; `basis` angeben; nichts erfinden).
  Vorschläge ersetzen nur Regeln mit Status `vorgeschlagen`; bestätigte und handangelegte bleiben.
- **Zuordnen:** Knopf „Posteingang zuordnen“. Je Aktivität Mandat, Vorgang, Grund, Sicherheit –
  oder Vorschlag „neuer Vorgang“ (F/E7). Mock-Heuristik: Schadennummer → Adresse/Alias →
  Schlüsselwörter; „Hausgeld“ → `anderer_vorgang`.
- **Zusammenfassung:** 2–3 Sätze je Vorgang, auf Knopfdruck neu.
- **Tageslimit (E4):** Zähler in `settings`; bei Erreichen Hinweis statt KI-Aufruf.

---

## 8. Bildschirme

Navigation wie im Entwurf: **Übersicht · Chancen · Fälle · Verträge · Abrechnung · Einstellungen**.
Jede leere Seite erklärt kurz, was hier hingehört, und führt zum nächsten Schritt.

| Route | Inhalt |
|---|---|
| `/login` | Demo-Passwort. |
| `/` Übersicht | **Erste Schritte** mit Haken: 1 Verwaltung & Mitarbeitende · 2 Mandat anlegen · 3 Vertrag hochladen und Regeln bestätigen · 4 E-Mails/Termine erfassen · 5 Posteingang zuordnen · 6 Zeit eintragen · 7 Chance prüfen und freigeben · 8 Exportieren. Daneben „Beispieldaten laden“. |
| `/einstellungen` | Verwaltung (Name), Mitarbeitende (anlegen/ändern), Beispieldaten laden, Alles löschen, KI-Status (eingerichtet? heute genutzt x/50). |
| `/vertraege` | Mandate als Tabelle, **„Mandat anlegen“** (Formular). |
| `/vertraege/[mandateId]` | Mandatsdaten bearbeiten; **Vertrag hinzufügen** (PDF oder Text, Version, gültig von/bis). Danach Entwurf 01: Vertragstext mit markierten Klauseln, Regelkarten, „Regeln vorschlagen“, Bestätigen/Bearbeiten, **„Regel von Hand anlegen“**. |
| `/faelle` | Vorgänge als Tabelle, **„Vorgang anlegen“**; Hinweis „Posteingang: n neue Aktivitäten“. |
| `/faelle/posteingang` | Unzugeordnete Aktivitäten; **„Aktivität erfassen“** (Formular), **„.eml hochladen“**, **„Posteingang zuordnen“** (KI). Ergebnis je Zeile mit Grund und Sicherheit; KI-Vorschläge für neue Vorgänge mit „Anlegen“. |
| `/faelle/[caseId]` | Entwurf 02: Zeitleiste, Zuordnung ändern/bestätigen, Zusammenfassung, Zeit-Eingabe, Status. |
| `/chancen` | Entwurf 03: Kennzahlen, Filter Status/WEG, Tabelle, Aktionen (Prüfen, Zeit anfragen → Hinweis, Details). |
| `/chancen/[findingId]` | Entwurf 04: Abrechnungsvorschlag, Prüfschritte, Vertragsbezug, Belege, Nachweis-Paket; Freigeben / Korrigieren / Verwerfen (mit Grund). |
| `/chancen/[findingId]/nachweis` | Druckbare HTML-Seite (Rechenweg, Klauseln, Belegliste). |
| `/abrechnung` | Entwurf 05: Statusleiste je Fund (Rechnung gestellt/Bezahlt manuell), CSV-Vorschau + Download, Quartalsbalken, Doppelversand-Schutz. |
| `/abrechnung/rechnungen` | Bestehende ERP-Rechnungen: **CSV importieren**, einzeln anlegen, Liste mit Stand. |

---

## 9. Beispieldaten (Knopf „Beispieldaten laden“)

Exakt Briefing Abschnitt 8: DonauHaus Verwaltung GmbH, M. Huber und S. Kraus, 7 Mandate, Verträge,
ERP-Rechnungen, Leitfall mit 14 Aktivitäten, sechs weitere Fälle. Dazu:
- Stichtag 29.11.2026 (E10), Fund-Nummern wie in den Entwürfen (E11).
- Sonnenhof-Vertrag ohne Regeln (für „Regeln vorschlagen“); die übrigen sechs mit bestätigten Regeln.
- Die 14 Sonnenhof-Aktivitäten liegen unzugeordnet im Posteingang; Vorgang F-2611-048 existiert.
- Ortstermin 04.11.: durchgeführt, nicht Regelbetreuung.

---

## 10. Meilensteine

Nach jedem Meilenstein: `npm test`, `typecheck`, `lint`, kurze Zusammenfassung (3–5 Sätze), Commit.

| | Inhalt | Ergebnis |
|---|---|---|
| **M1** | Projekt, Datenbank-Schema, lokale DB, Layout mit Navigation, Passwortschutz, Einstellungen (Verwaltung, Mitarbeitende, Alles löschen) | Leere App läuft, man kann sich einloggen und Mitarbeitende anlegen |
| **M2** | Rechenlogik + alle Tests | Tests grün, Leitfall = 43.040 Cent |
| **M3** | Mandate, Verträge (PDF/Text), KI Regeln (Live + Mock), Regeln bestätigen/bearbeiten/von Hand | Eigener Vertrag → Regeln bestätigt |
| **M4** | Posteingang (Formular, .eml), KI-Zuordnung mit Vorgangs-Vorschlag, Vorgänge, Fallakte mit Zeit | Eigene Mails → Vorgang → Zeit → Fund entsteht |
| **M5** | Chancen, Prüfung, Nachweis-Seite | Freigabe mit allen Prüfschritten |
| **M6** | ERP-Rechnungen (CSV/Formular), Abrechnung, CSV-Export, Doppelversand-Schutz | Zweiter Export wird blockiert |
| **M7** | Beispieldaten-Knopf, „Erste Schritte“, `npm run eval`, README | Demo-Pfad aus dem Briefing läuft |
| **M8** | Online: Supabase-Projekt + Vercel (Anleitung Schritt für Schritt) | Demo-Link funktioniert |

**Definition of Done**
1. *Von Grund auf:* Mitarbeitende anlegen → Mandat → Vertrag als PDF → Regeln vorschlagen und
   bestätigen → E-Mails/Termin erfassen → Posteingang zuordnen → Zeit eintragen → Chance prüfen →
   freigeben → CSV exportieren → zweiter Export blockiert.
2. *Mit Beispieldaten:* Beispieldaten laden → Sonnenhof 12 → Regeln vorschlagen → 5.3, 5.4, 5.5
   bestätigen → Posteingang zuordnen → Beiratsprotokoll bestätigen → 3,8 h → CH-4187 = 430,40 € →
   freigeben → CSV (Export #12) → zweiter Export blockiert.

Beide Pfade sind im Browser durchgespielt (Stand M7).

---

## 11. Nicht im Prototyp

Echter Login/Rollen/Mandantenfähigkeit (nur Demo-Passwort), echte Anbindung an Postfach, Kalender
oder ERP (nur Formular, .eml- und CSV-Import), Dashboard mit Trends, automatischer Rechnungsversand,
Zahlungsabgleich, Zeitschätzung durch KI, echtes PDF für das Nachweis-Paket (HTML-Druckansicht),
Ablage der Original-PDFs, Regeltyp „Prozent“.
