import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

// Smoke test for the integration suite: the linked project is reachable and
// accepts our publishable key. Real RLS tests (anon / trader / admin) arrive
// with the schema in Iteration 2.
describe("Supabase connection", () => {
  const { url, publishableKey } = getSupabasePublicEnv();

  it("accepts the publishable key", async () => {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
    });
    expect(res.status).toBe(200);
  });

  it("rejects requests with a wrong key", async () => {
    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: "sb_publishable_definitely_wrong" },
    });
    expect(res.status).toBe(401);
  });

  it("treats a fresh client as signed out (anon)", async () => {
    const supabase = createClient(url, publishableKey, {
      auth: { persistSession: false },
    });
    const { data, error } = await supabase.auth.getClaims();
    expect(error).toBeNull();
    expect(data).toBeNull();
  });
});
