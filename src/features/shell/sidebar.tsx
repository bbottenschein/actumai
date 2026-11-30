"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./logo";
import { isActive, NAV_ITEMS } from "./nav-items";

export function Sidebar({ verwaltung }: { verwaltung: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`block rounded-lg px-4 py-2.5 text-[15px] transition-colors ${
                active ? "bg-nav-active font-semibold text-white" : "text-nav-text hover:bg-nav-hover hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Mobil: obere Leiste mit Menü-Knopf */}
      <div className="flex items-center justify-between bg-nav px-4 py-3 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-nav-text hover:bg-nav-hover"
        >
          {open ? "Schließen" : "Menü"}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Hauptnavigation" className="bg-nav px-3 pb-4 lg:hidden">
          {links}
        </nav>
      )}

      {/* Desktop: feste Seitenleiste */}
      <aside className="hidden w-64 shrink-0 flex-col bg-nav px-4 py-6 lg:flex">
        <div className="mb-8 px-2">
          <Logo />
          {verwaltung && <p className="mt-2 truncate text-xs text-nav-text">{verwaltung}</p>}
        </div>
        <nav aria-label="Hauptnavigation">{links}</nav>
        <p className="mt-auto px-2 text-xs text-nav-text/70">Prototyp · nur fiktive Daten</p>
      </aside>
    </>
  );
}
