"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { quick } from "@/app/actions";
import { PRODUCTS, addDays, pct, usd, type Rates } from "@/lib/pricing";
import { DEFAULTS, LIMITS, STATES, TRADES, allowed, linesFor, suggested, tradeFrom, type Answers, type CoverKey } from "@/lib/quote";
import { Brand, Legal } from "./brand";
import { Count } from "./count";
import { Photo, photoFor } from "./photo";
import { Money, YearOf } from "./quote-form";
import { count } from "./seen";
import { Go } from "./ui";

/** What's true of the business, and the cover it leads to. */
const FACTS: [CoverKey, string, string, string, string][] = [
  ["property", "I have a shop, office or workspace", "So a fire or theft doesn't finish the business.", "They have a shop, office or workspace", "So a fire or theft doesn't finish the business."],
  ["liability", "I deal with customers or the public", "Someone trips, or you break something of theirs.", "They deal with customers or the public", "Someone trips, or they break something."],
  ["auto", "I use a vehicle for work", "Your personal car insurance usually won't pay for work trips.", "They use a vehicle for work", "Personal car insurance usually won't pay for work trips."],
  ["workers", "I have staff", "Medical bills and lost wages if they're hurt at work.", "They have staff", "Medical bills and lost wages if someone's hurt at work."],
  ["cyber", "I keep customer details online", "The clean-up after a hack or a leak.", "They keep customer details online", "The clean-up after a hack or a leak."],
];
/** A broker answering for a client. `share` is their commission in basis points, or null if their role doesn't see money. */
export type ForClient = { share: number | null };
const Why = ({ children }: { children: React.ReactNode }) => <details className="whyask"><summary>Why we ask</summary><p>{children}</p></details>;
const STAGES = ["You", "Needs", "Amounts", "Start"];

/** Four questions, then the price, then who it's for. Nothing is saved with us until the last screen. Brokers get the same questions, about their client. */
export function Ask({ trade: first, need, today, blocked, list, client }: { client?: ForClient; list: { version: number; rates: Rates }; trade: string; need?: CoverKey; today: string; blocked: Record<string, CoverKey[]> }) {
  const forClient = Boolean(client), KEEP = client ? "corgi-client-quote" : "corgi-quote", say = (you: string, they: string) => (client ? they : you);
  const [trade, setTrade] = useState(first), [step, setStep] = useState(first ? 1 : 0), [told, setTold] = useState("");
  const want = (t: string) => allowed([...suggested(t), ...(need ? [need] : [])]);
  const [a, setA] = useState<Answers>({ state: "CA", ...DEFAULTS, vehicleName: "", start: today, covers: first ? want(first) : [] });
  const [r, send] = useActionState(quick, {}), top = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  const put = (x: Partial<Answers>) => setA((p) => ({ ...p, ...x }));
  const go = (n: number) => { moved.current = true; setStep(n); if (n > step && !client) count(["start", "q2", "q3", "q4", "priced"][n]); };
  // A refresh keeps the answers. They stay in this tab and hold nothing about who you are.
  useEffect(() => { try { const x = JSON.parse(sessionStorage.getItem(KEEP) ?? "null"); if (x && (!first || x.trade === first) && x.a?.start >= today) { setTrade(x.trade); setA(x.a); setStep(Math.min(x.step, 4)); } } catch { /* start fresh */ } }, [first, today, KEEP]);
  // A refresh keeps a client's answers. Leaving the page drops them, so the next client starts clean.
  useEffect(() => { if (forClient) return () => { try { sessionStorage.removeItem(KEEP); } catch { /* private mode */ } }; }, [forClient, KEEP]);
  useEffect(() => { if (trade && moved.current) try { sessionStorage.setItem(KEEP, JSON.stringify({ trade, a, step })); } catch { /* private mode */ } }, [trade, a, step, KEEP]);
  useEffect(() => { if (moved.current) { top.current?.focus(); scrollTo(0, 0); } }, [step]);
  const pick = (t: string) => { setTrade(t); put({ covers: want(t) }); go(1); };
  const gone = blocked[a.state ?? ""] ?? [], covers = (a.covers ?? []).filter((c) => !gone.includes(c)), final: Answers = { ...a, covers, tenure: covers.includes("property") ? a.tenure : "none" };
  const has = (c: CoverKey) => (a.covers ?? []).includes(c), lines = linesFor(final, list.rates), total = lines.reduce((n, l) => n + l.annual, 0), left = gone.filter(has);
  const next = (n: number) => (e: React.FormEvent) => { e.preventDefault(); go(n); };
  const Yes = ({ k, label, why }: { k: "sprinklers" | "claims"; label: string; why: string }) => <fieldset className="yn"><legend>{label}</legend><div>{(["yes", "no"] as const).map((o) => <label key={o} className={a[k] === o ? "on" : ""}><input type="radio" name={k} required checked={a[k] === o} onChange={() => put({ [k]: o })} />{o === "yes" ? "Yes" : "No"}</label>)}</div><Why>{why}</Why></fieldset>;
  const Title = ({ children }: { children: string }) => <h1 ref={top} tabIndex={-1}>{children}</h1>;
  // The portal already has a main, and a page can only have one.
  const Body = client ? "div" : "main";
  return (
    <div className={client ? "askpage inside" : "askpage"}>
      {!client && <header className="top"><Brand href="/" /><nav className="pills" aria-label="Account"><Link href="/help/get-a-price">Help</Link><Link href="/signin">Log in</Link></nav></header>}
      <ol className="stages" aria-label="Your progress">{STAGES.map((t, i) => <li key={t} className={i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}>{i ? t : say(t, "Client")}</li>)}</ol>
      <div className="asksplit"><Body className="askbody">
        {step > 0 && <button type="button" className="link" onClick={() => go(step - 1)}>Back</button>}
        {step === 0 && <div className="ask"><Title>{say("What do you do?", "What does your client do?")}</Title>
          <form className="tell" onSubmit={(e) => { e.preventDefault(); const t = tradeFrom(String(new FormData(e.currentTarget).get("work"))); if (t) pick(t); else setTold("We don't know that one yet. Pick the closest below."); }}><input name="work" required maxLength={80} aria-label={say("Say what you do", "Say what they do")} placeholder={say("I'm a plumber", "They run a bakery")} /><button className="btn">Next</button><p role="status">{told}</p></form>
          <div className="trades5">{TRADES.map((t) => <button type="button" key={t} onClick={() => pick(t)}><Photo name={photoFor(t)} w={320} h={320} decorative /><b>{t}</b></button>)}</div></div>}
        {step === 1 && <form className="ask" onSubmit={next(2)}><div><Title>Which of these are true?</Title><p className="sub">We've ticked what a {trade.toLowerCase()} usually needs.</p></div>
          <div className="covers">{FACTS.map(([c, mine, whyMine, theirs, whyTheirs]) => [c, say(mine, theirs), say(whyMine, whyTheirs)] as const).map(([c, t, why]) => <label key={c} className={`t-${c} ${has(c) ? "on" : ""}`}><input type="checkbox" checked={has(c)} onChange={() => put({ covers: allowed(has(c) ? a.covers!.filter((x) => x !== c) : [...a.covers!, c]) })} /><span><b>{t}</b>{has(c) ? <>{say("You", "They")} need <u>{PRODUCTS[c].label.toLowerCase()}</u>. {why}</> : why}</span></label>)}</div>
          <button className="btn" disabled={!a.covers?.length}>Next</button></form>}
        {step === 2 && <form className="ask" onSubmit={next(3)}><div><Title>How much is there to cover?</Title><p className="sub">A rough guess is fine. {say("You", "Either of you")} can change it later.</p></div>
          {has("property") && <div className="group kind t-property"><h2>{PRODUCTS.property.label}</h2><Money label="Cost to replace everything inside" value={a.property!} set={(n) => put({ property: n })} min={20000} max={500000} step={5000} /><Why>Property cover is priced on this. Count stock, tools and furniture at what they'd cost new.</Why>
            <fieldset className="opts"><legend>{say("Do you rent or own the space?", "Do they rent or own the space?")}</legend>{([["rent", say("I rent it", "They rent it")], ["own", say("I own the building", "They own the building")]] as const).map(([k, t]) => <label key={k} className={a.tenure === k ? "on" : ""}><input type="radio" name="tenure" required checked={a.tenure === k} onChange={() => put({ tenure: k })} />{t}</label>)}<small>We cover what's inside, not the building.</small></fieldset>
            {Yes({ k: "sprinklers", label: "Are there sprinklers?", why: "Fires do less damage where there are sprinklers." + (list.rates.noSprinklers ? ` The yearly rate is ${pct(list.rates.property)} with them, and ${pct(list.rates.property + list.rates.noSprinklers)} without.` : "") })}</div>}
          {has("auto") && <div className="group kind t-auto"><h2>{PRODUCTS.auto.label}</h2><label>Which vehicle?<input required maxLength={60} value={a.vehicleName ?? ""} placeholder="Delivery van" onChange={(e) => put({ vehicleName: e.target.value })} /></label><Money label="What it's worth" value={a.vehicle!} set={(n) => put({ vehicle: n })} min={5000} max={150000} step={1000} /><Why>It's the most we'd pay if the vehicle is stolen or written off, before {say("your", "their")} first $1,000.</Why></div>}
          {has("workers") && <div className="group kind t-workers"><h2>{PRODUCTS.workers.label}</h2><Money label="Yearly payroll" value={a.payroll!} set={(n) => put({ payroll: n })} min={20000} max={1000000} step={10000} /><Why>This cover pays lost wages, so the price follows what {say("you pay your", "they pay their")} staff.</Why></div>}
          {has("liability") && <div className="group kind t-liability"><h2>{PRODUCTS.liability.label}</h2><label>Most we'd pay for one public claim<select value={a.liability} onChange={(e) => put({ liability: Number(e.target.value) })}>{LIMITS.liability.map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label><Why>Landlords and clients often ask for a set amount. {say("Check your contract if you have one.", "Ask if they have a contract to check.")}</Why></div>}
          {has("cyber") && <div className="group kind t-cyber"><h2>{PRODUCTS.cyber.label}</h2><label>Most we'd pay for one cyber claim<select value={a.cyber} onChange={(e) => put({ cyber: Number(e.target.value) })}>{LIMITS.cyber.map((n) => <option key={n} value={n}>{usd(n)}</option>)}</select></label></div>}
          <button className="btn">Next</button></form>}
        {step === 3 && <form className="ask" onSubmit={next(4)}><Title>Where, and from when?</Title>
          <div className="group"><label>State<select value={a.state} onChange={(e) => put({ state: e.target.value })}>{Object.entries(STATES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}<option value="other">Another state</option></select></label>
            {a.state === "other" ? <p className="note bad">We don't sell in other states yet.</p> : left.length > 0 && <p className="note bad">{covers.length ? <>We can't sell {left.map((c) => PRODUCTS[c].label.toLowerCase()).join(" or ")} in {STATES[a.state as keyof typeof STATES]} yet, so it's left out of the price.</> : <>We can't sell any of this in {STATES[a.state as keyof typeof STATES]} yet.</>}</p>}
            <Why>Each state decides which cover can be sold there.</Why></div>
          <label>First day of cover<input type="date" required min={today} max={addDays(today, 60)} value={a.start} onChange={(e) => put({ start: e.target.value })} /><small>Up to 60 days ahead. You can fix it later if it's wrong.</small></label>
          {Yes({ k: "claims", label: "Any claims in the last 3 years?", why: "It doesn't change the price here. A person checks the quote before it can be bought." })}
          <button className="btn" disabled={a.state === "other" || !covers.length}>See my price</button></form>}
        {step === 4 && <form className="ask" action={send}><div><Title>{`${usd(total)} for the year`}</Title><p className="sub">About ${(total / 36500).toFixed(2)} a day. {say("Tell us who it's for", "Say who the client is")} and we'll keep this price for 30 days.</p></div>
          {r.error && <p className="note bad" role="alert">{r.error}</p>}
          {client && <input type="hidden" name="by" value="broker" />}<input type="hidden" name="list" value={list.version} /><input type="hidden" name="trade" value={trade} /><input type="hidden" name="answers" value={JSON.stringify(final)} />
          <label>Business name<input name="business" required maxLength={80} autoComplete="organization" /></label>
          <label>{say("Your name", "Owner's name")}<input name="owner" required maxLength={80} autoComplete="name" /></label>
          <label>{say("Work email", "Owner's email")}<input name="email" type="email" required maxLength={120} autoComplete="email" /><small>{say("You log", "They log")} in with this. Use a made-up one, like you@example.com.</small></label>
          <label>Street address<input name="street" required maxLength={100} autoComplete="street-address" /></label>
          <div className="two2"><label>City<input name="city" required maxLength={60} autoComplete="address-level2" /></label><label>ZIP code<input name="zip" required inputMode="numeric" pattern="\d{5}" title="5 numbers" maxLength={5} autoComplete="postal-code" /></label></div>
          <Go>Keep this price</Go><p className="fine">Unofficial Corgi work trial demo. Not real insurance.</p></form>}
        {!client && <Legal />}</Body>
        <aside className="grow" aria-label={say("Your policy so far", "Their policy so far")}><div className="stay"><div className="growhead"><span>{say("Your year", "Their year")}{step === 4 ? "" : " so far"}</span><b data-total={step ? total : 0}><Count value={step ? total : 0} show={usd} /></b></div>
          {step > 0 && lines.length > 0 ? <YearOf lines={lines} max={Math.max(total, 250_000)} /> : <div className="pline small empty"><p>{say("Your", "Their")} cover appears here as you answer.</p></div>}
          <div className="ends"><span>First day</span><span>Last day</span></div>
          {step > 0 && <dl className="lines">{lines.map((l) => <div key={l.product}><dt>{l.name}</dt><dd>{usd(l.annual)}</dd></div>)}</dl>}
          {client && client.share !== null && step > 0 && <p className="earn">You'd earn <b data-cut={Math.round((total * client.share) / 10000)}>{usd(Math.round((total * client.share) / 10000))}</b> <small>{client.share / 100}% of what they pay</small></p>}
          <p className="fine">Taller costs more a day. {say("You", "They")} can cancel on any day and get the rest back.</p></div></aside></div>
    </div>
  );
}
