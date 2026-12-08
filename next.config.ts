import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `next build` writes the whole site as plain HTML/CSS/JS to ./out (no Node server needed).
  output: "export",
  reactStrictMode: false,
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  experimental: {
    // The root layout lives in the (site) route group, so unmatched URLs use app/global-not-found.tsx (exported as 404.html).
    globalNotFound: true,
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
