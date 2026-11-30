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

## Prüfen

```bash
npm test && npm run typecheck && npm run lint && npm run build
```
