"use client";

import { useFormStatus } from "react-dom";
import { button } from "./styles";

export function SubmitButton({
  children,
  variant = "primary",
  pendingLabel,
  pending: pendingProp,
}: {
  children: React.ReactNode;
  variant?: keyof typeof button;
  pendingLabel?: string;
  /** Von useFormAction; sonst gilt der Status des umgebenden <form action>. */
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button type="submit" disabled={pending} className={button[variant]}>
      {pending ? (pendingLabel ?? "Speichern …") : children}
    </button>
  );
}
