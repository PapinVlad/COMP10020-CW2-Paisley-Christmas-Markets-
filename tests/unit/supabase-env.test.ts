import { describe, expect, it } from "vitest";
import { parseSupabasePublicEnv } from "@/lib/supabase/env";

describe("parseSupabasePublicEnv", () => {
  it("accepts a valid URL and key", () => {
    expect(
      parseSupabasePublicEnv({
        url: "https://example.supabase.co",
        publishableKey: "sb_publishable_test",
      }),
    ).toEqual({ url: "https://example.supabase.co", publishableKey: "sb_publishable_test" });
  });

  it("explains what is missing when nothing is configured", () => {
    expect(() => parseSupabasePublicEnv({ url: undefined, publishableKey: undefined })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL.*NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it("rejects a URL that is not a URL", () => {
    expect(() =>
      parseSupabasePublicEnv({ url: "not a url", publishableKey: "sb_publishable_test" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL must be a valid URL/);
  });

  it("rejects an empty key", () => {
    expect(() =>
      parseSupabasePublicEnv({ url: "https://example.supabase.co", publishableKey: "" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set/);
  });
});
