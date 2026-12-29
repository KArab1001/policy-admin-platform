import Link from "next/link";
import { decidePrices } from "@/app/actions";
import { Head, Portal, Table } from "@/components/portal";
import { PriceEditor, PriceTest } from "@/components/price-editor";
import { Go } from "@/components/ui";
import { query } from "@/lib/db";
import { RATE_KEYS, book, changes, latestDay, liveList, nextList, pastLists, rateName, type PriceList } from "@/lib/prices";
import { PRODUCTS, annualPremium, basisOf, niceDate, pct, usd, type Rates } from "@/lib/pricing";
import { COVERS, DEFAULTS, LIMITS } from "@/lib/quote";
import { VALUES, today } from "@/lib/services";
import { canChange, requireAdmin, visiting } from "@/lib/session";
export const dynamic = "force-dynamic";
const AMOUNT = { property: DEFAULTS.property, liability: DEFAULTS.liability, auto: DEFAULTS.vehicle, workers: DEFAULTS.payroll, cyber: DEFAULTS.cyber };
const Diff = ({ a, b }: { a: Rates; b: Rates }) => <ul className="diff">{changes(a, b).map((k) => <li key={k}><span>{rateName(k)}</span><span>{pct(a[k])} → <b>{pct(b[k])}</b></span></li>)}</ul>;
const full = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
const by = (p: PriceList) => (p.approved_by === p.made_by ? `Written and approved by the same person: ${p.made_by}.` : `Written by ${p.made_by}. Approved by ${p.approved_by}.`);
const range = `Any amount from ${usd(VALUES.min)} to ${usd(VALUES.max)}`, pick = (l: readonly number[]) => `${l.slice(0, -1).map(usd).join(", ")} or ${usd(l[l.length - 1])}`;
const CHOICES = { property: range, liability: pick(LIMITS.liability), auto: range, workers: range, cyber: pick(LIMITS.cyber) };
const CANCEL = [["When", "Any day of the policy term."], ["Earned premium", "Annual premium × days in force ÷ days in the term."], ["Refund", "Everything billed above earned premium."], ["Fee", "None."], ["Who can cancel", "The customer, their broker or our staff, with a reason."], ["Statement", "Each coverage gets its own line on the statement. Earlier lines stay as they were."]];
export default async function Products({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), sp = await searchParams, t = today();
  const [live, next, past, sold, [open]] = await Promise.all([liveList(), nextList(), pastLists(), book(), query<{ n: number }>("select count(*)::int as n from quotes where status='open' and step>=3 and expires_on>=$1", [t])]);
  const write = canChange(me, "prices") || visiting(me), decide = canChange(me, "rules") || visiting(me), old = past.find((p) => p.id === sp.from), draft = next?.status === "draft" ? next : null, waiting = next?.status === "approved" ? next : null;
  const editing = !waiting && write && (!draft || sp.edit);
  const at = waiting ? 3 : draft ? 2 : 0;
  return <Portal me={me} at="/admin/products" notice={sp}><Head title="Products and rates" sub={<>Price list {live.version} is live, since {niceDate(live.live_from!)}. <Link href="/help/change-a-price">Guide</Link></>} />
    <section><h2>Current rates</h2><Table empty="" cols={[["Coverage"], ["Basis"], ["Annual rate", "r"], ["Example", "r"]]} rows={[...COVERS.map((c) => [PRODUCTS[c].label, c === "property" ? "Insured value" : basisOf(c), pct(live.rates[c]), `${usd(AMOUNT[c])} costs ${usd(annualPremium(AMOUNT[c], live.rates[c]))} a year`]), ["No sprinkler surcharge", "Added to property", pct(live.rates.noSprinklers), `${usd(AMOUNT.property)} costs ${usd(annualPremium(AMOUNT.property, live.rates.noSprinklers))} more`]]} />
      <p className="fine gap">State availability is set in <Link href="/admin/compliance">Compliance</Link>.</p></section>
    <section><h2>Limits</h2><Table empty="" cols={[["Coverage"], ["Basis"], ["Options"]]} rows={COVERS.map((c) => [PRODUCTS[c].label, c === "property" ? "Insured value" : basisOf(c), CHOICES[c]])} /></section>
    <section><h2>Cancellation</h2><dl className="lines rules">{CANCEL.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="fine gap">Limits and cancelling are the same for every customer and can't be changed on this page. Customers read the cancelling rules in <Link href="/legal/refunds">Cancelling and refunds</Link>.</p></section>
    <section id="change"><h2>{waiting ? `Price list ${waiting.version} is approved` : draft ? `Price list ${draft.version} is a draft` : "Change a price"}</h2>
      <ol className="steps4" aria-label="Where this change is">{["Write", "Test", "Approve", "Live"].map((s, i) => <li key={s} className={i < at ? "done" : ""} aria-current={i === at ? "step" : undefined}>{s}</li>)}</ol>
      {waiting && <div className="stack"><p>It goes live by itself on <b>{niceDate(waiting.live_from!)}</b>. {by(waiting)}</p><Diff a={live.rates} b={waiting.rates} />
        {decide && <form action={decidePrices}><input type="hidden" name="listId" value={waiting.id} /><input type="hidden" name="do" value="drop" /><Go className="btn line">Withdraw</Go></form>}</div>}
      {draft && !sp.edit && <div className="pricer"><div className="stack"><p><b>{draft.made_by}:</b> {draft.reason}</p><Diff a={live.rates} b={draft.rates} />
          {decide ? <form action={decidePrices} className="stack"><input type="hidden" name="listId" value={draft.id} /><input type="hidden" name="seen" value={draft.updated_at} />
            <label>Go live on<input type="date" name="from" required min={t} max={latestDay()} defaultValue={t} /></label><label className="tick"><input type="checkbox" name="checked" required /><span>I've checked the test and I want these prices</span></label><Go>Approve</Go></form> : <p className="note plain">The owner has to approve this.</p>}
          {write && <div className="acts left"><Link className="btn line" href="/admin/products?edit=1#change">Edit</Link><form action={decidePrices}><input type="hidden" name="listId" value={draft.id} /><input type="hidden" name="do" value="drop" /><Go className="link">Delete</Go></form></div>}</div>
        <PriceTest live={live.rates} next={draft.rates} book={sold} held={open.n} /></div>}
      {editing && <PriceEditor key={old?.id ?? draft?.id ?? live.id} live={live.rates} start={old?.rates ?? draft?.rates ?? live.rates} reason={old ? `Back to the prices from list ${old.version}` : draft?.reason} book={sold} held={open.n} />}
      {!write && !next && <p className="sub">An underwriter or the owner can write a change.</p>}</section>
    <section><h2>Rate history</h2><ul className="rows">{past.map((p, i) => <li key={p.id}><span><b>List {p.version}{p.id === live.id ? ", live now" : ""}</b><small>{full(p.reason)} {past[i + 1] && RATE_KEYS.some((k) => past[i + 1].rates[k] !== p.rates[k]) && changes(past[i + 1].rates, p.rates).map((k) => `${rateName(k)} ${pct(past[i + 1].rates[k])} to ${pct(p.rates[k])}`).join(", ") + "."}</small>
        <small>From {niceDate(p.live_from!)}. {p.version === 1 ? "Set up with the site." : by(p)}</small></span>{write && !next && p.id !== live.id && <Link className="btn line" href={`/admin/products?from=${p.id}#change`}>Reuse</Link>}</li>)}</ul>
      <p className="fine gap">Sample prices made up for this demo. Approved lists can't be edited.</p></section></Portal>;
}
