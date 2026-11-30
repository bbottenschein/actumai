import type { NextConfig } from "next";

// Cache Components ist bewusst aus: Alle Seiten hängen von der Datenbank und vom
// Demo-Zugang ab und werden pro Request gerendert. Siehe CLAUDE.md.
const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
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
