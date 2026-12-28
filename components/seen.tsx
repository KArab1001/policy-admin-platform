"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
const KEY: Record<string, string> = { "/": "home", "/insurance": "insurance", "/brokers": "brokers", "/claims": "claims", "/help": "help", "/get-started": "start" };
export const count = (what: string) => { navigator.sendBeacon?.("/api/seen", what); };
/** Adds one to today's count for this page. It sends the page's name and nothing else. */
export function Seen() {
  const at = KEY[usePathname()];
  useEffect(() => { if (at) count(at); }, [at]);
  return null;
}
