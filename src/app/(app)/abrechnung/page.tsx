import type { Metadata } from "next";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";

export const metadata: Metadata = { title: "Abrechnung" };

export default function Page() {
  return (
    <>
      <PageHeader title="Abrechnung" />
      <EmptyState title="Noch nichts abzurechnen">
        Freigegebene Chancen erscheinen hier als Positionen für den CSV-Export an die Buchhaltung.
      </EmptyState>
    </>
  );
}
