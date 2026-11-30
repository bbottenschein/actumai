import type { Metadata } from "next";
import { EmptyState } from "@/features/ui/empty-state";
import { PageHeader } from "@/features/ui/page-header";

export const metadata: Metadata = { title: "Fälle" };

export default function Page() {
  return (
    <>
      <PageHeader title="Fälle" />
      <EmptyState title="Noch keine Vorgänge">
        Ein Vorgang bündelt alles zu einem Anliegen, etwa einem Wasserschaden: E-Mails, Anrufe, Termine, Protokolle und die erfasste Zeit.
      </EmptyState>
    </>
  );
}
