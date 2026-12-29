"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { quick } from "@/app/actions";
import { PRODUCTS, addDays, basisOf, isDate, niceDate, termEnd, usd, type Rates } from "@/lib/pricing";
import { COVERS, LIMITS, PAYS, STATES, TRADES, allowed, linesFor, tradeFrom, type Answers, type CoverKey } from "@/lib/quote";
import { Brand, Legal } from "./brand";
import { Money } from "./quote-form";
import { count } from "./seen";
import { Go } from "./ui";
import { Voyage } from "./voyage";

/** A client the broker already looks after, with the address from their last quote. */
export type Client = { id: string; business: string; owner: string; email: string; trade: string; street: string; city: string; state: string; zip: string };
/** `share` is the broker's commission in basis points, or null if their role doesn't see money. */
export type ForClient = { share: number | null; clients: Client[]; chosen?: string };
const NEW: Client = { id: "", business: "", owner: "", email: "", trade: "", street: "", city: "", state: "", zip: "" };
const Why = ({ children }: { children: React.ReactNode }) => <small>{children}</small>;

/** Business, coverage, limits, term, then the quote. No price is shown until everything that sets it has been answered. A broker starts with the client. */
export function Ask({ trade: first, need, today, blocked, list, client }: { client?: ForClient; list: { version: number; rates: Rates }; trade: string; need: CoverKey[]; today: string; blocked: Record<string, CoverKey[]> }) {
  const forClient = Boolean(client), KEEP = client ? "corgi-client-quote" : "corgi-quote", picked = client?.clients.find((c) => c.id === client.chosen);
  const start = need;
  const [who, setWho] = useState<Client>(picked ?? NEW), [adding, setAdding] = useState(Boolean(client) && !picked);
  const [trade, setTrade] = useState(picked?.trade ?? first), [step, setStep] = useState(first ? 1 : 0), [told, setTold] = useState("");
  const [a, setA] = useState<Answers>({ state: picked?.state, vehicleName: "", start: today, covers: start });
  const [r, send] = useActionState(quick, {}), top = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  const put = (x: Partial<Answers>) => setA((p) => ({ ...p, ...x }));
  const go = (n: number) => { moved.current = true; setStep(n); if (n > step && !client) count(["start", "q2", "q3", "q4", "priced"][n]); };
  // A refresh keeps the answers in this tab. A client chosen from their own page wins over anything kept.
  useEffect(() => { if (client?.chosen) return; try { const x = JSON.parse(sessionStorage.getItem(KEEP) ?? "null"); if (x && (!first || x.trade === first) && x.a?.start >= today) { setTrade(x.trade); setA(x.a); if (x.who) { setWho(x.who); setAdding(!x.who.id); } setStep(Math.min(x.step, 4)); } } catch { /* start fresh */ } }, [first, today, KEEP, client?.chosen]);
  // Leaving the page drops a client's answers, so the next client starts clean.
  useEffect(() => { if (forClient) return () => { try { sessionStorage.removeItem(KEEP); } catch { /* private mode */ } }; }, [forClient, KEEP]);
  useEffect(() => { if (trade && moved.current) try { sessionStorage.setItem(KEEP, JSON.stringify({ trade, a, step, ...(forClient && { who }) })); } catch { /* private mode */ } }, [trade, a, step, who, forClient, KEEP]);
  useEffect(() => { if (moved.current) { top.current?.focus(); scrollTo(0, 0); } }, [step]);
  const pick = (t: string) => { setTrade(t); go(1); };
  const gone = blocked[a.state ?? ""] ?? [], covers = (a.covers ?? []).filter((c) => !gone.includes(c)), final: Answers = { ...a, covers, tenure: covers.includes("property") ? a.tenure : "none" };
  const has = (c: CoverKey) => (a.covers ?? []).includes(c), lines = linesFor(final, list.rates), total = lines.reduce((n, l) => n + l.annual, 0), left = gone.filter(has);
  const next = (n: number) => (e: React.FormEvent) => { e.preventDefault(); go(n); };
  const Yes = ({ k, label, why }: { k: "sprinklers" | "claims"; label: string; why: string }) => <fieldset className="yn"><legend>{label}</legend><div>{(["yes", "no"] as const).map((o) => <label key={o} className={a[k] === o ? "on" : ""}><input type="radio" name={k} required checked={a[k] === o} onChange={() => put({ [k]: o })} />{o === "yes" ? "Yes" : "No"}</label>)}</div><Why>{why}</Why></fieldset>;
  const text = (k: keyof Client, label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{label}<input name={k} required maxLength={80} value={who[k]} onChange={(e) => setWho({ ...who, [k]: e.target.value })} {...more} /></label>;
  const heads: [string, string?][] = [client ? (adding ? ["New client"] : [who.business, "Confirm the client's details."]) : ["Business type"], ["Coverage", "Select the coverage to quote."], ["Limits and values", "Estimates are accepted. These can be changed mid-term."], ["Policy term"], [`${usd(total)} annual premium`, "Save the quote to hold this premium for 30 days."]];
  const stages = [client ? "Client" : "Business", "Coverage", "Limits", "Term", "Quote"];
  const cut = client?.share ? Math.round((total * client.share) / 10000) : 0;
  const entered = [client ? <>{who.business}<br />{trade}</> : trade, step > 2 ? `${covers.length} selected` : covers.map((c) => PRODUCTS[c].label).join(", "), lines.map((l) => <span key={l.product}>{l.name}, {usd(l.insuredValue)}</span>), isDate(a.start) && <>{niceDate(a.start)} to {niceDate(termEnd(a.start))}</>];
  // The portal already has a main, and a page can only have one.
  const Body = client ? "div" : "main";
  const back = step > 0 && <button type="button" className="link up" onClick={() => go(step - 1)}>Back</button>;
  const head = <>{back}<div className="head"><div><h1 key={step} ref={top} tabIndex={-1}>{step === 4 ? <><span className="sr">{heads[4][0]}</span><span aria-hidden="true"><span className="roll">{[...usd(total)].map((d, i) => <i key={i} style={{ "--n": i } as React.CSSProperties}>{d}</i>)}</span> annual premium</span></> : heads[step][0]}</h1><p className="sub">Step {step + 1} of 5{client && step > 0 && `, quote for ${who.business}`}</p></div></div></>;
  return (
    <div className={client ? "askpage inside" : "askpage"}>
      {!client && <Voyage at={step}><header className="top"><Brand href="/" /><nav className="pills" aria-label="Account"><Link href="/help/get-a-price">Help</Link><Link href="/signin">Login</Link></nav></header></Voyage>}
      {client && head}
      <div className="asksplit"><Body className="askbody">{!client && head}{heads[step][1] && <p className="sub">{heads[step][1]}</p>}
        {step === 0 && !client && <div className="ask">
          <div className="types">{TRADES.map((t) => <button type="button" key={t} onClick={() => pick(t)}><b>{t}</b><span aria-hidden="true">→</span></button>)}</div>
          <form className="tell" onSubmit={(e) => { e.preventDefault(); const t = tradeFrom(String(new FormData(e.currentTarget).get("work"))); if (t) pick(t); else setTold("No match found. Select the closest business type above."); }}><label htmlFor="work">Not listed? Describe your operations</label><input id="work" name="work" required maxLength={80} placeholder="Commercial plumbing" /><button className="btn line">Search</button><p role="status">{told}</p></form></div>}
        {step === 0 && client && <form className="ask" onSubmit={next(1)}>
          {<>
            {who.id ? <dl className="lines"><div><dt>Contact</dt><dd>{who.owner}<small>{who.email}</small></dd></div><div><dt>Business type</dt><dd>{trade}</dd></div></dl> : <>
              {text("business", "Business name")}<div className="two2">{text("owner", "Contact name")}{text("email", "Contact email", { type: "email", maxLength: 120 })}</div>
              <label>Business type<select required value={trade} onChange={(e) => { setTrade(e.target.value); }}><option value="" disabled>Select a type</option>{TRADES.map((t) => <option key={t}>{t}</option>)}</select></label></>}
            {text("street", "Business address", { maxLength: 100 })}
            <div className="three">{text("city", "City", { maxLength: 60 })}<label>State<select required value={a.state ?? ""} onChange={(e) => put({ state: e.target.value })}><option value="" disabled>Select</option>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>{text("zip", "ZIP code", { inputMode: "numeric", pattern: "\\d{5}", title: "5 numbers", maxLength: 5 })}</div></>}
          <button className="btn">Next</button></form>}
        {step === 1 && <form className="ask" onSubmit={next(2)}>
          <div className="covers">{COVERS.map((c) => { const no = client && gone.includes(c); return <label key={c} className={has(c) && !no ? "on" : ""}><input type="checkbox" checked={has(c) && !no} disabled={no} onChange={() => put({ covers: allowed(has(c) ? a.covers!.filter((x) => x !== c) : [...a.covers!, c]) })} /><span><b>{PRODUCTS[c].label}</b>{no ? `Not available in ${STATES[a.state as keyof typeof STATES]}.` : PAYS[c]}</span></label>; })}</div>
          <button className="btn" disabled={!(client ? covers : a.covers ?? []).length}>Next</button></form>}
        {step === 2 && <form className="ask" onSubmit={next(3)}>
          {has("property") && <div className="group kind"><h2>{PRODUCTS.property.label}</h2><Money label="Replacement cost of contents" value={a.property} set={(n) => put({ property: n })} /><Why>Stock, tools, furniture and equipment at today's replacement cost.</Why>
            <fieldset className="opts"><legend>Premises</legend>{([["rent", "Leased"], ["own", "Owned"]] as const).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}<small>The building itself is not covered.</small></fieldset>
            {Yes({ k: "sprinklers", label: "Automatic sprinkler system", why: "Affects the property rate." })}</div>}
          {has("auto") && <div className="group kind"><h2>{PRODUCTS.auto.label}</h2><label>Vehicle<input required maxLength={60} value={a.vehicleName ?? ""} placeholder="2023 Ford Transit" onChange={(e) => put({ vehicleName: e.target.value })} /></label><Money label="Vehicle value" value={a.vehicle} set={(n) => put({ vehicle: n })} /><Why>The most the policy pays for a total loss, less the $1,000 deductible.</Why></div>}
          {has("workers") && <div className="group kind"><h2>{PRODUCTS.workers.label}</h2><Money label="Annual payroll" value={a.payroll} set={(n) => put({ payroll: n })} /><Why>Premium is rated on payroll.</Why></div>}
          {has("liability") && <div className="group kind"><h2>{PRODUCTS.liability.label}</h2><label>Per-occurrence limit<select required value={a.liability ?? ""} onChange={(e) => put({ liability: Number(e.target.value) })}><option value="" disabled>Select</option>{LIMITS.liability.map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label><Why>Leases and client contracts often specify a minimum limit.</Why></div>}
          {has("cyber") && <div className="group kind"><h2>{PRODUCTS.cyber.label}</h2><label>Per-claim limit<select required value={a.cyber ?? ""} onChange={(e) => put({ cyber: Number(e.target.value) })}><option value="" disabled>Select</option>{LIMITS.cyber.map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label></div>}
          <button className="btn">Next</button></form>}
        {step === 3 && <form className="ask" onSubmit={next(4)}>
          {!client && <div className="group"><label>State<select required value={a.state ?? ""} onChange={(e) => put({ state: e.target.value })}><option value="" disabled>Select</option>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
            {a.state === "other" ? <p className="note bad">Coverage isn't available in other states yet.</p> : left.length > 0 && <p className="note bad">{covers.length ? <>{left.map((c) => PRODUCTS[c].label).join(" and ")} {left.length > 1 ? "aren't" : "isn't"} available in {STATES[a.state as keyof typeof STATES]}, so the quote leaves {left.length > 1 ? "them" : "it"} out.</> : <>None of the selected coverage is available in {STATES[a.state as keyof typeof STATES]}.</>}</p>}</div>}
          <label>Effective date<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>12-month term, starting up to 60 days from today.</small></label>
          {Yes({ k: "claims", label: "Claims in the last 3 years", why: "Prior claims are referred to an underwriter before the policy can be issued." })}
          <button className="btn" disabled={a.state === "other" || !covers.length}>Quote</button></form>}
        {step === 4 && <form className="ask" action={send}>
          {r.error && <p className="note bad" role="alert">{r.error}</p>}
          <input type="hidden" name="list" value={list.version} /><input type="hidden" name="trade" value={trade} /><input type="hidden" name="answers" value={JSON.stringify(final)} />
          <dl className="lines priced">{lines.map((l) => <div key={l.product}><dt>{l.name}<small>{basisOf(l.product)} {usd(l.insuredValue)}</small></dt><dd>{usd(l.annual)}</dd></div>)}</dl>
          {client ? <><input type="hidden" name="by" value="broker" />{(["id", "business", "owner", "email", "street", "city", "zip"] as const).map((k) => <input key={k} type="hidden" name={k === "id" ? "customerId" : k} value={who[k]} />)}
            {client.share !== null && <p className="earn">Commission at {client.share / 100}% <b data-cut={cut}>{usd(cut)}</b></p>}</> : <>
            <label>Business name<input name="business" required maxLength={80} autoComplete="organization" /></label>
            <div className="two2"><label>Contact name<input name="owner" required maxLength={80} autoComplete="name" /></label><label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label></div>
            <label>Business address<input name="street" required maxLength={100} autoComplete="street-address" /></label>
            <div className="two2"><label>City<input name="city" required maxLength={60} autoComplete="address-level2" /></label><label>ZIP code<input name="zip" required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" /></label></div></>}
          <Go>Save</Go>{!client && <p className="fine">Unofficial trial demo. Not real insurance. Use a made-up email, such as you@example.com.</p>}</form>}
        {!client && <Legal />}</Body>
        <aside className="grow" aria-label="Quote summary" data-total={step === 4 ? total : undefined}><ol className="steps">{stages.map((t, n) => <li key={t} aria-current={n === step ? "step" : undefined} className={n < step ? "done" : undefined}><b>{t}</b>{n < step && <span>{entered[n]}</span>}</li>)}</ol></aside></div>
    </div>
  );
}
