import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow opening the dev site via 127.0.0.1 / LAN IP (otherwise the page loads but buttons do nothing).
  allowedDevOrigins: ["127.0.0.1", "localhost", "*.local", "172.19.80.1"],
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
