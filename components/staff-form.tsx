"use client";
import { useActionState } from "react";
import { newStaff } from "@/app/actions";
import { Copy } from "./copy";
import { Go } from "./ui";
/** The password comes back in the reply, never in the address bar, and is gone when the page is left. */
export function NewStaff({ roles }: { roles: [string, string][] }) {
  const [r, go] = useActionState(newStaff, {} as { password?: string; email?: string; error?: string });
  if (r.password) return <div className="stack" role="status"><p className="note ok"><b>Copy this password now.</b> We only show it once. Send it to {r.email} yourself.</p><Copy url={r.password} label="Password" button="Copy password" /></div>;
  return <form action={go} className="stack">{r.error && <p className="note bad" role="alert">{r.error}</p>}
    <label>Name<input name="name" required maxLength={60} autoComplete="off" /></label><label>Email<input name="email" type="email" required maxLength={200} autoComplete="off" /></label>
    <label>Role<select name="role">{roles.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label><Go>Add them</Go></form>;
}
