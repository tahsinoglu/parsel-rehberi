import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Basit statik üretim yeterli; Cache Components kapalı (bkz. DECISIONS.md)
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
