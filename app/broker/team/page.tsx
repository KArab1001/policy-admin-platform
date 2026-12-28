import { Head, Portal, Table } from "@/components/portal";
import { usd } from "@/lib/pricing";
import { requireBroker } from "@/lib/session";
import { customers, team } from "@/lib/sales";
export const dynamic = "force-dynamic";
export default async function Team() {
  const me = await requireBroker(), u = me.user, [people, list] = await Promise.all([team(u.broker_id), customers({ brokerId: u.broker_id })]);
  return <Portal me={me} at="/broker/team"><Head title="Your team" sub={`${people.length} ${people.length === 1 ? "person works" : "people work"} for ${u.broker}. Each one only sees what their job needs.`} />
    <section><h2>People</h2><Table empty="" cols={[["Name"], ["Role"], ["Clients", "r"], ...(u.role === "owner" ? [["Commission earned", "r"] as [string, "r"]] : [])]} rows={people.map((p) => { const mine = list.filter((c) => c.agent_id === p.id); return [p.name, p.role[0].toUpperCase() + p.role.slice(1), mine.length, ...(u.role === "owner" ? [usd(Math.round((mine.reduce((n, c) => n + c.collected, 0) * u.commission_bps) / 10000))] : [])]; })} /></section>
    <section><h2>What each role can do</h2><Table empty="" cols={[["Job"], ["Owner"], ["Agent"], ["Assistant"]]} rows={[["See clients", "Everyone's", "Their own", "Everyone's"], ["Prepare quotes", "Yes", "Yes", "Yes"], ["Issue, change and cancel policies", "Yes", "Yes", "No"], ["See commission", "Everyone's", "Their own", "No"]]} /><p className="fine">Sign in as each person to see the difference. Adding people isn't built in this demo.</p></section></Portal>;
}
