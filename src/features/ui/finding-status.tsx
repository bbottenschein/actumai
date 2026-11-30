import type { FindingStatus } from "@/lib/db/schema";
import { Chip, type ChipTone } from "./chip";

export const FINDING_STATUS: Record<FindingStatus, { label: string; tone: ChipTone }> = {
  neu: { label: "Neu", tone: "info" },
  in_pruefung: { label: "In Prüfung", tone: "review" },
  wartet: { label: "Wartet", tone: "warn" },
  freigegeben: { label: "Freigegeben", tone: "ok" },
  exportiert: { label: "Exportiert", tone: "ok" },
  rechnung_gestellt: { label: "Rechnung gestellt", tone: "ok" },
  bezahlt: { label: "Bezahlt", tone: "ok" },
  verworfen: { label: "Verworfen", tone: "neutral" },
};

export function FindingStatusChip({ status }: { status: FindingStatus }) {
  const s = FINDING_STATUS[status];
  return <Chip tone={s.tone}>{s.label}</Chip>;
}
