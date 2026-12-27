import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./globals.css";
export const metadata: Metadata = { title: "The Insured: insurance for beauty studios", description: "Beauty is in the eye of the insured." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
