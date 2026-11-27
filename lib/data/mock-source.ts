import "server-only";

import db from "@/mock/db.json";
import type { Collection, DataSource } from "@/lib/data/source";

/**
 * The mock API (Iteration 1).
 *
 * - With MOCK_API_URL set (e.g. http://localhost:3001 while `npm run mock` runs
 *   json-server), rows come over HTTP from the mock server, exactly as they
 *   will from a real API.
 * - Without it (production on Vercel, CI, tests), the same mock/db.json is read
 *   from the bundle, so the site works with no server running.
 *
 * Either way the rows are filtered here as well, so both paths return the same data.
 */
export function createMockSource(baseUrl = process.env.MOCK_API_URL): DataSource {
  return {
    name: "mock",
    async rows(collection: Collection, marketId?: string) {
      const all = baseUrl ? await fetchRows(baseUrl, collection, marketId) : (db[collection] as unknown[]);
      return marketId ? all.filter((row) => (row as { market_id?: string }).market_id === marketId) : all;
    },
  };
}

async function fetchRows(baseUrl: string, collection: Collection, marketId?: string): Promise<unknown[]> {
  const url = new URL(`/${collection}`, baseUrl);
  if (marketId) url.searchParams.set("market_id", marketId);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Mock API ${url} answered ${res.status}`);
  const body: unknown = await res.json();
  if (!Array.isArray(body)) throw new Error(`Mock API ${url} did not return a list`);
  return body;
}
