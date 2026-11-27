import type { NextConfig } from "next";
import { getDefaultMarketSlug } from "./lib/markets/slug";

// Read once at build time; a missing or invalid value fails the build with a clear message.
const defaultMarketSlug = getDefaultMarketSlug();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // "/" has no page of its own: it sends visitors to the default market.
  // 307 (not permanent), because the default market can change between seasons.
  async redirects() {
    return [{ source: "/", destination: `/${defaultMarketSlug}`, permanent: false }];
  },
};

export default nextConfig;
