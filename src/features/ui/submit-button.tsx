"use client";

import { useFormStatus } from "react-dom";
import { button } from "./styles";

export function SubmitButton({
  children,
  variant = "primary",
  pendingLabel,
}: {
  children: React.ReactNode;
  variant?: keyof typeof button;
  pendingLabel?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={button[variant]}>
      {pending ? (pendingLabel ?? "Speichern …") : children}
    </button>
  );
}
