"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { inputBase } from "@/features/ui/styles";

const STATUS = [
  ["", "Status: alle"],
  ["offen", "offen"],
  ["neu", "Neu"],
  ["in_pruefung", "In Prüfung"],
  ["wartet", "Wartet"],
  ["freigegeben", "Freigegeben"],
  ["abgerechnet", "Exportiert / abgerechnet"],
  ["verworfen", "Verworfen"],
] as const;

/** Filter nach Status und WEG; wirkt sofort über die Adresszeile (teilbar, Zurück-Knopf geht). */
export function ChancenFilter({ mandates }: { mandates: { id: string; wegName: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(next.size ? `${pathname}?${next}` : pathname);
  };
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <select aria-label="Status" value={params.get("status") ?? ""} onChange={(e) => set("status", e.target.value)} className={`${inputBase} w-auto font-medium`}>
        {STATUS.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <select aria-label="WEG" value={params.get("weg") ?? ""} onChange={(e) => set("weg", e.target.value)} className={`${inputBase} w-auto font-medium`}>
        <option value="">WEG: alle</option>
        {mandates.map((m) => (
          <option key={m.id} value={m.id}>
            {m.wegName}
          </option>
        ))}
      </select>
    </div>
  );
}
