"use client";
import { useFormStatus } from "react-dom";
export function Go({ children, className = "btn", disabled }: { children: React.ReactNode; className?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending || disabled}>{pending ? "Working…" : children}</button>;
}
