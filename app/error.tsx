"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Brand, Legal } from "@/components/brand";
export default function Broken({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="sheet lost"><Brand href="/" /><h1>Something went wrong</h1><p>If you were making a payment or a change, check Billing before trying again.</p>{error.digest && <p className="fine">Reference: {error.digest}</p>}
    <div className="acts left"><button className="btn" onClick={() => location.reload()}>Reload</button><Link className="btn line" href="/contact">Contact</Link></div><Legal /></main>;
}
