import { SpaDog } from "@/components/spa-dog";
import { enter } from "./actions";
import { listCustomers, resetDemo } from "@/lib/services";
export const dynamic = "force-dynamic";

export default async function Home() {
  await resetDemo(true);
  const customers = await listCustomers();
  return (
    <main className="door">
      <header className="top"><p className="logo">The Insured</p><span>Built for the Corgi work trial</span></header>
      <section className="hello">
        <SpaDog />
        <h1>Beauty is in the eye of <em>the insured.</em></h1>
        <p className="lead">Property and equipment cover for beauty studios, with a receipt behind every dollar.</p>
      </section>
      <section className="keys" aria-label="Choose a role">
        <form action={enter}>
          <h2>Policyholder</h2>
          <p>See your cover, pay what's due and check your statement.</p>
          <label>Studio
            <select name="who" defaultValue={customers.find((c) => c.business === "Amara Skin Studio")?.id}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.business} ({c.owner})</option>)}
            </select>
          </label>
          <button className="btn">Open my studio</button>
        </form>
        <form action={enter}>
          <h2>Broker</h2>
          <p>Issue policies, add cover, fix dates and cancel.</p>
          <input type="hidden" name="who" value="broker" />
          <button className="btn plum">Open the broker desk</button>
        </form>
        <p className="fine">An independent concept with fictional studios, not a Corgi product. No password needed and no real money moves.</p>
      </section>
    </main>
  );
}
