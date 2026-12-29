import { getMe } from "@/lib/session";
import { Portal } from "./portal";
import { Site } from "./site";
/** Help looks like the place you came from: your account if you're logged in, the public site if not. */
export async function Chrome({ at = "/help", children }: { at?: string; children: React.ReactNode }) {
  const me = await getMe();
  return me ? <Portal me={me} at={me.role === "holder" ? at : "/help"}>{children}</Portal> : <Site>{children}</Site>;
}
