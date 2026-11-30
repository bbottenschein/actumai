import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { databaseUrl } from "@/lib/env";
import { connectionOptions } from "./connection-options";
import * as schema from "./schema";

// Eine Verbindung je Server-Instanz. In der Entwicklung überlebt sie Hot Reloads.
const globalForDb = globalThis as unknown as { actumSql?: postgres.Sql };

function connection() {
  if (!globalForDb.actumSql) {
    const url = databaseUrl();
    globalForDb.actumSql = postgres(url, {
      ...connectionOptions(url),
      // Serverless: wenige Verbindungen je Instanz, der Supabase-Pooler verteilt.
      max: 3,
      idle_timeout: 20,
    });
  }
  return globalForDb.actumSql;
}

export const db = drizzle({ client: connection(), schema });
export type Db = typeof db;
