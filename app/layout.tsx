import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "./globals.css";
import "./site.css";
export const metadata: Metadata = { title: "Corgi (unofficial trial demo): business insurance", description: "A work trial demo for managing commercial insurance policies. Not a Corgi product or real insurance.", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
