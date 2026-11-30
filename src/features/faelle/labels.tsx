import type { ChipTone } from "@/features/ui/chip";

export const QUELLE_LABEL: Record<string, string> = {
  email: "E-Mail",
  telefon: "Telefonnotiz",
  kalender: "Kalender",
  protokoll: "Protokoll",
};

export const SICHERHEIT: Record<string, { label: string; tone: ChipTone }> = {
  sicher: { label: "sicher", tone: "ok" },
  pruefen: { label: "bitte prüfen", tone: "warn" },
  anderer_vorgang: { label: "anderer Vorgang", tone: "neutral" },
  offen: { label: "offen", tone: "info" },
};

const ICON: Record<string, { zeichen: string; farbe: string }> = {
  email: { zeichen: "@", farbe: "bg-info" },
  telefon: { zeichen: "☎", farbe: "bg-ok" },
  kalender: { zeichen: "▦", farbe: "bg-review" },
  protokoll: { zeichen: "≡", farbe: "bg-muted" },
};

export function QuelleIcon({ quelle }: { quelle: string }) {
  const i = ICON[quelle] ?? ICON.email;
  return (
    <span
      aria-hidden
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${i.farbe}`}
    >
      {i.zeichen}
    </span>
  );
}
