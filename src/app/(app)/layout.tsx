import { getSettings } from "@/features/settings/queries";
import { Sidebar } from "@/features/shell/sidebar";
import { requireSession } from "@/lib/auth/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireSession();
  const s = await getSettings();
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <Sidebar verwaltung={s.verwaltungName} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
