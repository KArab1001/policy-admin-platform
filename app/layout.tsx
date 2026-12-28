import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/geist";
import "@fontsource-variable/fraunces";
import "./globals.css";
export const metadata: Metadata = { title: "Corgi (unofficial trial demo): commercial insurance", description: "A work trial demo for managing commercial insurance policies. Not a Corgi product or real insurance.", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
