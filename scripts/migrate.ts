// Spielt die Migrationen aus drizzle/ in die Datenbank aus DATABASE_URL ein.
//   DATABASE_URL=… npm run db:migrate
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { connectionOptions } from "../src/lib/db/connection-options";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL fehlt.");
  process.exit(1);
}

async function main(databaseUrl: string) {
  const sql = postgres(databaseUrl, { ...connectionOptions(databaseUrl), max: 1, onnotice: () => {} });
  await migrate(drizzle({ client: sql }), { migrationsFolder: "drizzle" });
  await sql.end();
  console.log("Migrationen eingespielt.");
}

main(url).catch((error) => {
  console.error(error);
  process.exit(1);
});
