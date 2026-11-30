import type { Metadata } from "next";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";

export const metadata: Metadata = { title: "Verträge" };

export default function Page() {
  return (
    <>
      <PageHeader title="Verträge" />
      <EmptyState title="Noch keine Mandate">
        Leg zuerst eine WEG an. Danach lädst du ihren Verwaltervertrag hoch, und die KI schlägt daraus Regeln für die Sondervergütung vor.
      </EmptyState>
    </>
  );
}
