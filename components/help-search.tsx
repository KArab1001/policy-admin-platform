"use client";
import { useState } from "react";
import Link from "next/link";
import { search } from "@/lib/help";
export function HelpSearch() {
  const [text, setText] = useState(""), found = search(text), asked = text.trim().length > 2;
  return <div className="helpsearch"><label className="sr" htmlFor="help">Search help</label><input id="help" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Why did my price change?" autoComplete="off" />
    <p className="sr" role="status">{asked ? `${found.length} found` : ""}</p>
    {asked && (found.length ? <ul className="links">{found.map((f) => <li key={f.title}><Link href={f.href}><span><b>{f.title}</b><small>{f.text}</small></span></Link></li>)}</ul> : <p>Nothing matches that. <Link href="/contact">Ask us</Link></p>)}</div>;
}
