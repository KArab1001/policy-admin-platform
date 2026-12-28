"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Brand, Legal } from "@/components/brand";
export default function Broken({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="sheet lost"><Brand href="/" /><h1>That didn't load</h1><p>Something went wrong on our side. If you were paying or changing something, check Billing before you try again.</p>{error.digest && <p className="fine">Reference: {error.digest}</p>}
    <div className="acts left"><button className="btn" onClick={() => location.reload()}>Try again</button><Link className="btn line" href="/contact">Tell us</Link></div><Legal /></main>;
}
