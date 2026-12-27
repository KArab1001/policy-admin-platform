import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./globals.css";
export const metadata: Metadata = { title: "Poise: insurance for beauty studios", description: "Your studio's glow-up, but make it insured." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
