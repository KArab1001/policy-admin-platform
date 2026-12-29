import { getPhoto } from "@/lib/photos";
import { canSee, getMe, visiting } from "@/lib/session";
export const dynamic = "force-dynamic";
/** A claim photo, for the customer, their broker and staff. A visitor sees sample data only, so not a photo someone uploaded. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getMe(), p = me && !visiting(me) ? await getPhoto((await params).id) : null;
  if (!me || !p || !canSee(me, { id: p.customer_id, broker_id: p.broker_id, agent_id: p.agent_id })) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(Buffer.from(p.data, "base64")), { headers: { "Content-Type": p.type, "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cache-Control": "private, no-store" } });
}
