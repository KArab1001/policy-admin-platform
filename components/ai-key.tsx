"use client";
import { useActionState } from "react";
import { makeKey } from "@/app/actions";
import { Copy } from "./copy";
import { Go } from "./ui";
/** The key comes back in the reply, never in the address bar, and disappears when the page is left. */
export function NewKey({ url }: { url: string }) {
  const [r, go] = useActionState(makeKey, {} as { key?: string; error?: string });
  if (r.key) return <div className="stack" role="status"><p className="note ok"><b>Copy this key now.</b> We only show it once.</p><Copy url={r.key} label="Key" button="Copy key" /><Copy url={url} label="Address" button="Copy address" />
    <p className="sub">In your AI app, add a custom MCP server with this address. Put the key in the Authorization header, after the word Bearer. Not every app allows that.</p></div>;
  return <form action={go} className="stack">{r.error && <p className="note bad" role="alert">{r.error}</p>}
    <label>Name it<input name="name" required maxLength={40} placeholder="Office assistant" /></label>
    <label className="tick"><input type="checkbox" name="claims" defaultChecked /><span>It can draft claims<small>You check each one before it's sent.</small></span></label><Go>Make a key</Go></form>;
}
