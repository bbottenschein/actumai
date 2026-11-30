/** Vergleich für `npm run eval` (Briefing Abschnitt 11). Rein und getestet. */

export type ExpectedRule = {
  rule_key: string;
  typ: string | null;
  trigger_min: number | null;
  basis: string | null;
  satz_cent: number | null;
  betrag_cent: number | null;
  kategorie: string | null;
  status: string;
};

export type ActualRule = {
  ruleKey: string;
  typ: string | null;
  triggerMin: number | null;
  basis: string | null;
  satzCent: number | null;
  betragCent: number | null;
  kategorie: string | null;
  status: string;
};

export type RuleCheck = { ruleKey: string; gefunden: boolean; falscheFelder: string[] };

const FELDER: [label: string, exp: keyof ExpectedRule, act: keyof ActualRule][] = [
  ["Typ", "typ", "typ"],
  ["Satz", "satz_cent", "satzCent"],
  ["Betrag", "betrag_cent", "betragCent"],
  ["Trigger", "trigger_min", "triggerMin"],
  ["Basis", "basis", "basis"],
  ["Kategorie", "kategorie", "kategorie"],
  ["Status", "status", "status"],
];

export function compareRules(expected: ExpectedRule[], actual: ActualRule[]) {
  const checks: RuleCheck[] = expected.map((e) => {
    const a = actual.find((x) => x.ruleKey === e.rule_key);
    if (!a) return { ruleKey: e.rule_key, gefunden: false, falscheFelder: [] };
    return { ruleKey: e.rule_key, gefunden: true, falscheFelder: FELDER.filter(([, ek, ak]) => (e[ek] ?? null) !== (a[ak] ?? null)).map(([l]) => l) };
  });
  const korrekt = checks.filter((c) => c.gefunden && c.falscheFelder.length === 0).length;
  const zuKorrigieren = checks.reduce((n, c) => n + (c.gefunden ? c.falscheFelder.length : FELDER.length), 0);
  const zusaetzlich = actual.filter((a) => !expected.some((e) => e.rule_key === a.ruleKey)).map((a) => a.ruleKey);
  return { checks, korrekt, gesamt: expected.length, zuKorrigieren, zusaetzlich };
}

export type ExpectedAssignment = { vorgang: string | null; sicherheit: string };
export type ActualAssignment = { caseId: string | null; sicherheit: string };

export function compareAssignments(expected: ExpectedAssignment[], actual: ActualAssignment[]) {
  const checks = expected.map((e, i) => {
    const a = actual[i];
    return { vorgangOk: a?.caseId === e.vorgang, sicherheitOk: a?.sicherheit === e.sicherheit, erwartet: e, ist: a ?? null };
  });
  return {
    checks,
    richtig: checks.filter((c) => c.vorgangOk).length,
    sicherheitRichtig: checks.filter((c) => c.sicherheitOk).length,
    gesamt: expected.length,
  };
}
