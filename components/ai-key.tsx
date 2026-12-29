"use client";
import { useActionState } from "react";
import { makeKey } from "@/app/actions";
import { Copy } from "./copy";
import { Go } from "./ui";
/** The key comes back in the reply, never in the address bar, and disappears when the page is left. */
export function NewKey({ url }: { url: string }) {
  const [r, go] = useActionState(makeKey, {} as { key?: string; error?: string });
  if (r.key) return <div className="stack" role="status"><p className="note ok"><b>Copy this key now.</b> It is shown once.</p><Copy url={r.key} label="Key" button="Copy" /><Copy url={url} label="Address" button="Copy" />
    <p className="sub">In your AI app, add a custom MCP server with this address. Put the key in the Authorization header, after the word Bearer. Not every app allows that.</p></div>;
  return <form action={go} className="stack">{r.error && <p className="note bad" role="alert">{r.error}</p>}
    <label>Connection name<input name="name" required maxLength={40} placeholder="Office assistant" /></label>
    <label className="tick"><input type="checkbox" name="claims" defaultChecked /><span>Allow claim drafts<small>You review each draft before it is submitted.</small></span></label><Go>Create</Go></form>;
}
