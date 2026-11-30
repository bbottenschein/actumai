import type { Metadata } from "next";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";

export const metadata: Metadata = { title: "Chancen" };

export default function Page() {
  return (
    <>
      <PageHeader title="Chancen" />
      <EmptyState title="Noch keine Chancen">
        Chancen entstehen, sobald eine bestätigte Vertragsregel auf erfasste Leistungen trifft – zum Beispiel ein Ortstermin oder ein Schadensfall mit eingetragener Zeit.
      </EmptyState>
    </>
  );
}
