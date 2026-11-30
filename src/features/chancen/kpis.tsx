import { formatCent } from "@/lib/format";

export function Kpis({
  k,
}: {
  k: { offen: number; vorgeschlagenCent: number; fehlenderNachweis: number; freigegebenMonatCent: number };
}) {
  const items = [
    { label: "Offene Chancen", value: String(k.offen), cls: "" },
    { label: "Vorgeschlagen, netto", value: formatCent(k.vorgeschlagenCent), cls: "" },
    { label: "Fehlender Nachweis", value: String(k.fehlenderNachweis), cls: k.fehlenderNachweis > 0 ? "text-warn" : "" },
    { label: "Diesen Monat freigegeben", value: formatCent(k.freigegebenMonatCent), cls: "text-ok" },
  ];
  return (
    <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="rounded-xl border border-line bg-card p-5 shadow-sm">
          <dt className="text-sm text-muted">{i.label}</dt>
          <dd className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${i.cls}`}>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}
