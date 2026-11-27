import "server-only";

import type { DataSource } from "@/lib/data/source";

/** Placeholder until the schema exists (Iteration 2): same interface, real tables. */
export function createSupabaseSource(): DataSource {
  return {
    name: "supabase",
    async rows() {
      throw new Error("DATA_SOURCE=supabase is not available until the database schema exists (Iteration 2).");
    },
  };
}
