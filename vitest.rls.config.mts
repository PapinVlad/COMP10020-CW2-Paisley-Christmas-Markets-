import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// RLS / integration tests: talk to the linked Supabase project, so they need
// .env.local. They run one file at a time to avoid races on shared demo data.
// Run with `npm run test:rls`.
export default defineConfig(({ mode }) => ({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // "server-only" throws outside Next's server build; server modules are still tested directly.
      "server-only": fileURLToPath(new URL("./tests/unit/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/rls/**/*.test.ts"],
    env: loadEnv(mode, process.cwd(), ""),
    fileParallelism: false,
    testTimeout: 20_000,
  },
}));
