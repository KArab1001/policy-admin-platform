import type { NextConfig } from "next";
const config: NextConfig = { serverExternalPackages: ["@electric-sql/pglite", "pg"], experimental: { serverActions: { bodySizeLimit: "4.4mb" } } };
export default config;
