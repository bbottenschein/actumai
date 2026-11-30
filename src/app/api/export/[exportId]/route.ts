import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { hasSession } from "@/lib/auth/session";
import { db } from "@/lib/db/client";
import { exports } from "@/lib/db/schema";

/** CSV eines bereits erstellten Exports herunterladen (dieselbe Datei, kein neuer Export). */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/export/[exportId]">) {
  if (!(await hasSession())) return new Response("Nicht angemeldet", { status: 401 });
  const id = Number((await ctx.params).exportId);
  if (!Number.isInteger(id) || id < 1) return new Response("Unbekannter Export", { status: 404 });
  const [exp] = await db.select().from(exports).where(eq(exports.id, id)).limit(1);
  if (!exp) return new Response("Unbekannter Export", { status: 404 });
  return new Response(exp.dateiCsv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="actumai-export-${exp.id}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
