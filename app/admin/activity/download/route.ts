import { activity, isWho, toCsv } from "@/lib/audit";
import { requireAdmin } from "@/lib/session";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  await requireAdmin();
  const p = new URL(req.url).searchParams, who = p.get("who");
  return new Response("\uFEFF" + toCsv(await activity({ who: isWho(who) ? who : "all", find: p.get("find") ?? "", limit: 5000 })), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="activity.csv"', "Cache-Control": "no-store" } });
}
