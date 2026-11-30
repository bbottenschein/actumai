import type { Metadata } from "next";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";

export const metadata: Metadata = { title: "Posteingang" };

export default function Page() {
  return (
    <>
      <PageHeader title="Posteingang" crumbs={[{ label: "Fälle", href: "/faelle" }, { label: "Posteingang" }]} />
      <EmptyState title="Der Posteingang ist leer">
        Hier landen E-Mails, Telefonnotizen, Termine und Protokolle, bevor sie einem Vorgang zugeordnet sind.
      </EmptyState>
    </>
  );
}
