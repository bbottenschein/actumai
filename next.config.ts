import type { NextConfig } from "next";

// Cache Components ist bewusst aus: Alle Seiten hängen von der Datenbank und vom
// Demo-Zugang ab und werden pro Request gerendert. Siehe CLAUDE.md.
const nextConfig: NextConfig = {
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
