import { answer, whoseKey } from "@/lib/ai";
export const dynamic = "force-dynamic";
/** Where a customer's own AI assistant connects. The key is the only way in; sign-in cookies are ignored. */
export async function POST(req: Request) {
  const key = req.headers.get("authorization")?.match(/^Bearer (corgi_[\w-]{32})$/)?.[1], k = key ? await whoseKey(key) : null;
  if (!k) return Response.json({ error: "That key isn't valid, or it was switched off." }, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  const text = await req.text();
  if (text.length > 20_000) return Response.json({ error: "Too long." }, { status: 413 });
  let m: unknown;
  try { m = JSON.parse(text); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "That isn't JSON." } }, { status: 400 }); }
  const out = await answer(k, m);
  return out ? Response.json(out, { headers: { "Cache-Control": "no-store" } }) : new Response(null, { status: 202 });
}
