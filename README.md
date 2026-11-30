# ActumAI

Prototyp für Hausverwaltungen: findet erbrachte Leistungen, die laut Verwaltervertrag gesondert
vergütet werden dürfen, aber noch nicht abgerechnet sind. Die KI schlägt Regeln vor und ordnet
E-Mails zu – gerechnet wird regelbasiert, ein Mensch bestätigt und gibt frei.

- Plan und Entscheidungen: [`PLAN.md`](PLAN.md)
- Projektregeln: [`CLAUDE.md`](CLAUDE.md)

**Nur fiktive Daten verwenden.**

## Lokal starten

Voraussetzung: Node.js 22 und eine Postgres-Datenbank (z. B. `npx supabase start` oder ein
lokales Postgres 16).

```bash
npm install
cp .env.example .env.local      # DATABASE_URL und DEMO_PASSWORD eintragen
npm run db:migrate              # Tabellen anlegen (liest .env.local)
npm run dev
```

## KI

Ohne `ANTHROPIC_API_KEY` läuft die KI im Mock-Modus: Sie kennt nur den Beispielvertrag
(`fixtures/contracts/`, auch als PDF zum Ausprobieren). Mit Schlüssel nutzt ActumAI
`claude-sonnet-5-5` (änderbar über `ANTHROPIC_MODEL`), höchstens `AI_DAILY_LIMIT` Aufrufe am Tag.
Lehnt das Modell eine Anfrage ab, springt serverseitig automatisch ein anderes Modell ein.

## Prüfen

```bash
npm test && npm run typecheck && npm run lint && npm run build
```
