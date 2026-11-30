import type { NextConfig } from "next";

// Cache Components ist bewusst aus: Alle Seiten hängen von der Datenbank und vom
// Demo-Zugang ab und werden pro Request gerendert. Siehe CLAUDE.md.
const nextConfig: NextConfig = {
  experimental: {
    // Vertrags-PDFs bis 4 MB (Vercel nimmt höchstens ~4,5 MB pro Anfrage an).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
