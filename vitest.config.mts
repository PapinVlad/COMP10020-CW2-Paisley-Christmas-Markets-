import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Unit tests: fast, no network, no database. Run with `npm test`.
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/unit/setup.ts"],
  },
});
