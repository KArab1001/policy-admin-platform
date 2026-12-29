"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { money, niceDate } from "@/lib/pricing";
import { match, readDay, type Item } from "@/lib/find";
import { standing, type Flight, type Flown } from "./term";

type Own = { items: Item[]; flight?: { policy: Flight; covers: Flown[]; cancel: string } | null };
/** One box that opens any page, client or change, from the keyboard. A customer can also type a day to see the refund on it. */
export function Command({ pages, hint, today }: { pages: Item[]; hint: string; today: string }) {
  const box = useRef<HTMLDialogElement>(null), router = useRouter(), [own, setOwn] = useState<Own>({ items: [] }), [text, setText] = useState(""), [at, setAt] = useState(0), [key, setKey] = useState("");
  const open = () => { if (box.current?.open) return; setText(""); setAt(0); box.current?.showModal(); fetch("/api/find").then((r) => (r.ok ? r.json() : { items: [] })).then(setOwn).catch(() => {}); };
  useEffect(() => {
    setKey(/Mac|iP/.test(navigator.platform) ? "⌘K" : "Ctrl K");
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (box.current?.open) box.current.close(); else open(); } };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, []);
  const f = own.flight, day = f ? readDay(text, today) : null, inTerm = f && day && day >= f.policy.start && day < f.policy.end ? day : null, after = f && inTerm ? standing(f.policy, f.covers, inTerm).after : 0;
  const asked: Item[] = f && inTerm ? [{ name: `${after > 0 ? "Balance due" : "Refund"} if canceled ${niceDate(inTerm)}: ${money(Math.abs(after))}`, to: `${f.cancel}?on=${inTerm}`, kind: "Answer" }] : [];
  const list = [...asked, ...(asked.length ? [] : match([...own.items, ...pages], text))].slice(0, 9), pick = Math.min(at, list.length - 1);
  const go = (x?: Item) => { if (!x) return; box.current?.close(); router.push(x.to); };
  return <><button type="button" className="finder" onClick={open} aria-haspopup="dialog"><span>Search</span><kbd aria-hidden="true">{key}</kbd></button>
    <dialog ref={box} className="command" aria-label="Search" onClick={(e) => e.target === box.current && box.current?.close()}>
      <div><input autoFocus role="combobox" aria-expanded="true" aria-controls="found" aria-activedescendant={list.length ? `found-${pick}` : undefined} aria-label="Search pages and actions" placeholder={hint} value={text} maxLength={80} autoComplete="off" spellCheck={false} onChange={(e) => { setText(e.target.value); setAt(0); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (list.length) setAt((pick + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length); } else if (e.key === "Enter") { e.preventDefault(); go(list[pick]); } }} />
        <ul id="found" role="listbox" aria-label="Results">{list.map((x, i) => <li key={x.to + x.name} id={`found-${i}`} role="option" aria-selected={i === pick} onPointerMove={() => setAt(i)} onClick={() => go(x)}><b>{x.name}</b><span>{x.kind}</span></li>)}</ul>
        {!list.length && <p className="empty" role="status">Nothing matches.</p>}
        <footer><span>↑ ↓ to move</span><span>Enter to open</span><button type="button" className="link" onClick={() => box.current?.close()}>Close</button></footer></div>
    </dialog></>;
}
