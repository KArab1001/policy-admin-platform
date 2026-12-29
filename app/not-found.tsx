import Link from "next/link";
import { Brand, Legal } from "@/components/brand";
export const metadata = { title: "Page not found: Corgi (unofficial trial demo)" };
export default function Missing() {
  return <main className="sheet lost"><Brand href="/" /><h1>Page not found</h1><p>The link may be out of date.</p><div className="acts left"><Link className="btn" href="/">Home</Link><Link className="btn line" href="/signin">Login</Link></div><Legal /></main>;
}
