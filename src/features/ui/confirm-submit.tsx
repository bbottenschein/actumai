"use client";

/** Formular mit einem Knopf, der vor dem Absenden nachfragt (z. B. Löschen). */
export function ConfirmSubmit({
  action,
  fields,
  question,
  className,
  children,
}: {
  action: (fd: FormData) => Promise<void>;
  fields: Record<string, string>;
  question: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}
