import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/geist";
import "@fontsource-variable/fraunces";
import "./globals.css";
export const metadata: Metadata = { title: "Poise: insurance for beauty studios", description: "Answer 3 short steps and see what it costs to insure your studio." };
export default function Layout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
