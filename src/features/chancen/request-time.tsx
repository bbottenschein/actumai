"use client";

import { useEffect, useState } from "react";
import { button } from "@/features/ui/styles";

/** „Zeit anfragen“ – im Prototyp nur ein Hinweis, es wird nichts versendet (Briefing 7.3). */
export function RequestTimeButton({ person }: { person: string }) {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <>
      <button type="button" onClick={() => setToast(`Erinnerung an ${person || "die Verantwortlichen"} gesendet`)} className={button.secondary}>
        Zeit anfragen
      </button>
      {toast && (
        <div role="status" className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl bg-nav px-4 py-3 text-sm text-white shadow-lg">
          {toast}
          <span className="block text-xs text-nav-text">Prototyp: es wird nichts versendet.</span>
        </div>
      )}
    </>
  );
}
