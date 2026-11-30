import Link from "next/link";
import { button } from "./styles";

/** Leere Seite: kurz erklären, was hierher gehört, und zum nächsten Schritt führen. */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: { label: string; href: string };
}) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-card px-6 py-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mx-auto mt-2 max-w-xl text-sm text-muted">{children}</div>
      {action && (
        <Link href={action.href} className={`${button.primary} mt-5`}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
