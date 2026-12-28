import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/fraunces";
import "./globals.css";
export const metadata: Metadata = { title: "Corgi (unofficial trial demo): business insurance", description: "A work trial demo for managing commercial insurance policies. Not a Corgi product or real insurance.", robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><head><link rel="preconnect" href="https://images.pexels.com" /><link rel="preconnect" href="https://videos.pexels.com" /></head><body>{children}</body></html>; }
