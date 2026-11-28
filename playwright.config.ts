import { defineConfig, devices } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

// Load .env.local the same way Next.js does, so tests see DEFAULT_MARKET_SLUG.
// (@next/env ships with next and is version-locked to it.)
loadEnvConfig(process.cwd());

// E2E tests run against a production build (`next build && next start`),
// as the Next.js testing guide recommends: it behaves like the deployed site.
// A separate port keeps it clear of a running `npm run dev`.
const PORT = 3123;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  // The two widths the brief requires: desktop and a small phone.
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    // Like production: the public pages read Supabase, so an admin's change
    // shows on the map in the same test. Set DATA_SOURCE=mock to test the mock.
    env: { DATA_SOURCE: process.env.DATA_SOURCE || "supabase" },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
