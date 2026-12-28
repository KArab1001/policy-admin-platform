import { isPage, tally } from "@/lib/desk";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") !== "same-origin") return new Response(null, { status: 403 });
  const what = (await req.text()).slice(0, 20);
  if (isPage(what)) await tally(what);
  return new Response(null, { status: 204 });
}
