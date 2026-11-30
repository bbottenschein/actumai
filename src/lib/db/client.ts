import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { databaseUrl } from "@/lib/env";
import * as schema from "./schema";

// Eine Verbindung je Server-Instanz. In der Entwicklung überlebt sie Hot Reloads.
const globalForDb = globalThis as unknown as { actumSql?: postgres.Sql };

function connection() {
  if (!globalForDb.actumSql) {
    globalForDb.actumSql = postgres(databaseUrl(), {
      // Supabase Session/Transaction Pooler unterstützt keine Prepared Statements.
      prepare: false,
      max: 5,
    });
  }
  return globalForDb.actumSql;
}

export const db = drizzle({ client: connection(), schema });
export type Db = typeof db;
