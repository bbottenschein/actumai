import { requireSession } from "@/lib/auth/session";

/** Druckansichten ohne Navigation – ebenfalls nur mit Demo-Zugang. */
export default async function PrintLayout({ children }: LayoutProps<"/">) {
  await requireSession();
  return <main className="mx-auto max-w-3xl bg-card px-6 py-10 print:max-w-none print:px-0 print:py-0">{children}</main>;
}
