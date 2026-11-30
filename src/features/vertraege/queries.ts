import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { listStaff } from "@/features/settings/queries";
import { db } from "@/lib/db/client";
import { contracts, mandate, rules, staff } from "@/lib/db/schema";

/** „5.10“ nach „5.9“: Klausel-Nummern numerisch sortieren. */
export function compareRuleKeys(a: string, b: string): number {
  const pa = a.split(".").map((p) => Number.parseInt(p, 10));
  const pb = b.split(".").map((p) => Number.parseInt(p, 10));
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (Number.isNaN(pa[i]) ? -1 : (pa[i] ?? -1)) - (Number.isNaN(pb[i]) ? -1 : (pb[i] ?? -1));
    if (d !== 0) return d;
  }
  return a.localeCompare(b);
}

export async function listMandateOverview() {
  const [ms, cs, rs] = await Promise.all([
    db
      .select({ m: mandate, verantwortlich: staff.name })
      .from(mandate)
      .leftJoin(staff, eq(staff.id, mandate.verantwortlich))
      .orderBy(asc(mandate.objektId)),
    db.select().from(contracts).orderBy(desc(contracts.version)),
    db.select({ contractId: rules.contractId, status: rules.status }).from(rules),
  ]);
  return ms.map(({ m, verantwortlich }) => {
    const own = cs.filter((c) => c.mandateId === m.id);
    const ids = new Set(own.map((c) => c.id));
    const ownRules = rs.filter((r) => ids.has(r.contractId));
    return {
      ...m,
      verantwortlichName: verantwortlich,
      vertrag: own[0] ?? null,
      vertraege: own.length,
      bestaetigt: ownRules.filter((r) => r.status === "bestaetigt").length,
      zuPruefen: ownRules.filter((r) => r.status === "vorgeschlagen").length,
    };
  });
}

export async function getMandateDetail(id: string) {
  const [m] = await db.select().from(mandate).where(eq(mandate.id, id)).limit(1);
  if (!m) return null;
  const cs = await db.select().from(contracts).where(eq(contracts.mandateId, id)).orderBy(desc(contracts.version));
  const rs = cs.length
    ? await db.select().from(rules).where(inArray(rules.contractId, cs.map((c) => c.id)))
    : [];
  return {
    mandat: m,
    vertraege: cs.map((c) => ({
      ...c,
      regeln: rs.filter((r) => r.contractId === c.id).sort((a, b) => compareRuleKeys(a.ruleKey, b.ruleKey)),
    })),
    staff: await listStaff(),
  };
}

export type MandateDetail = NonNullable<Awaited<ReturnType<typeof getMandateDetail>>>;
export type ContractWithRules = MandateDetail["vertraege"][number];
export type RuleRow = ContractWithRules["regeln"][number];
