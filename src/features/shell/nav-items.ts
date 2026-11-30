/** Navigation wie in den Entwürfen. */
export const NAV_ITEMS = [
  { href: "/", label: "Übersicht" },
  { href: "/chancen", label: "Chancen" },
  { href: "/faelle", label: "Fälle" },
  { href: "/vertraege", label: "Verträge" },
  { href: "/abrechnung", label: "Abrechnung" },
  { href: "/einstellungen", label: "Einstellungen" },
] as const;

export function isActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
