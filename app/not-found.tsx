import Link from "next/link";
import { Brand, Legal } from "@/components/brand";
export const metadata = { title: "Page not found: Corgi (unofficial trial demo)" };
export default function Missing() {
  return <main className="sheet lost"><Brand href="/" /><h1>We can't find that page</h1><p>The link may be old, or typed slightly wrong. Your policies and quotes are safe.</p><div className="acts left"><Link className="btn" href="/">Go to the homepage</Link><Link className="btn line" href="/signin">Log in</Link></div><Legal /></main>;
}
