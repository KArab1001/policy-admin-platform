"use client";
import { createContext, useContext } from "react";
import { useFormStatus } from "react-dom";
/** On for visitors to the admin portal. The server refuses their changes too; this only saves them the trip. */
const Look = createContext(false);
export const LookOnly = ({ on, children }: { on: boolean; children: React.ReactNode }) => <Look.Provider value={on}>{children}</Look.Provider>;
export function Go({ children, className = "btn", disabled, ...rest }: { children: React.ReactNode; className?: string; disabled?: boolean; name?: string; value?: string }) {
  const { pending } = useFormStatus(), look = useContext(Look);
  return <button className={className} disabled={pending || disabled || look} title={look ? "Off for visitors" : undefined} {...rest}>{pending ? "Working…" : children}</button>;
}
