"use client";

import { button } from "@/features/ui/styles";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${button.primary} print:hidden`}>
      Drucken / als PDF speichern
    </button>
  );
}
