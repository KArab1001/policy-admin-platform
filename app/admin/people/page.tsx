import { changeStaff } from "@/app/actions";
import { Head, Portal, Table } from "@/components/portal";
import { NewStaff } from "@/components/staff-form";
import { Go } from "@/components/ui";
import { requireAdmin, visiting } from "@/lib/session";
import { ROLES, listStaff, may } from "@/lib/staff";
export const dynamic = "force-dynamic";
const JOBS = [["cover", "Quotes, policies, claims"], ["bill", "Send a bill"], ["money", "Refunds and payment checks"], ["prices", "Write a price change"], ["rules", "Approve prices, states and licenses"], ["messages", "Answer messages"], ["people", "Staff and sample data"]] as const;
export default async function People({ searchParams }: { searchParams: Promise<any> }) {
  const me = await requireAdmin(), all = await listStaff(), boss = may(me.staff, "people");
  return <Portal me={me} at="/admin/people" notice={await searchParams}><Head title="People" sub="Who can log in, and what each of them can do." />
    <section><h2>Staff</h2><Table empty="Nobody has logged in as staff yet." cols={[["Name"], ["Email"], ["Role"], [""]]} rows={all.map((p) => [p.name, visiting(me) ? "Hidden from visitors" : p.email,
      boss && p.role !== "owner" ? <form key="r" action={changeStaff} className="inline tight"><input type="hidden" name="staffId" value={p.id} /><select name="role" aria-label={`Role for ${p.name}`} defaultValue={p.role} key={p.role}><option value="underwriter">Underwriter</option><option value="finance">Finance</option></select><Go className="btn line">Save</Go></form> : ROLES[p.role].label,
      boss && p.role !== "owner" ? <form key="x" action={changeStaff}><input type="hidden" name="staffId" value={p.id} /><input type="hidden" name="do" value="remove" /><Go className="link">Switch off</Go></form> : ""])} /></section>
    {boss && <section><h2>Add someone</h2><NewStaff roles={[["underwriter", "Underwriter: quotes, policies and claims"], ["finance", "Finance: bills, refunds and payment checks"]]} /></section>}
    <section><h2>What each role can do</h2><Table empty="" cols={[["Job"], ...Object.values(ROLES).map((r) => [r.label] as [string])]} rows={JOBS.map(([k, t]) => [t, ...Object.keys(ROLES).map((r) => (may({ role: r as keyof typeof ROLES }, k) ? "Yes" : "No"))])} /><p className="fine">Everyone can look at everything.</p></section></Portal>;
}
