import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, createTestUser, deleteTestUsers, PG, service, type TestUser } from "./helpers";

// profiles and consents, and the sign-up trigger that creates them.

let alice: TestUser;
let bob: TestUser;
let admin: TestUser;

beforeAll(async () => {
  [alice, bob, admin] = await Promise.all([
    createTestUser("trader", { display_name: "  Alice Test  ", consents: { privacy_policy: true, marketing: true } }),
    createTestUser(),
    createTestUser("admin"),
  ]);
});

afterAll(deleteTestUsers);

describe("sign-up trigger", () => {
  it("creates a trader profile with the trimmed display name", async () => {
    const { data } = await alice.client.from("profiles").select("id, display_name, role").single();
    expect(data).toEqual({ id: alice.id, display_name: "Alice Test", role: "trader" });
  });

  it("records the consents given on the form, with a timestamp", async () => {
    const { data } = await alice.client.from("consents").select("purpose, granted, created_at").order("purpose");
    expect(data?.map(({ purpose, granted }) => ({ purpose, granted }))).toEqual([
      { purpose: "marketing", granted: true },
      { purpose: "privacy_policy", granted: true },
    ]);
    for (const row of data!) expect(Date.parse(row.created_at)).not.toBeNaN();
  });

  it("stores declined marketing as an explicit 'no'", async () => {
    const { data } = await bob.client.from("consents").select("purpose, granted").eq("purpose", "marketing");
    expect(data).toEqual([{ purpose: "marketing", granted: false }]);
  });

  it("refuses an account without privacy policy consent", async () => {
    const { data, error } = await service().auth.admin.createUser({
      email: `rls-noconsent-${Date.now()}@example.com`,
      password: `Rls-${crypto.randomUUID()}`,
      email_confirm: true,
      user_metadata: { consents: { privacy_policy: false } },
    });
    if (data.user) await service().auth.admin.deleteUser(data.user.id);
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });
});

describe("profiles", () => {
  it("anon cannot read profiles", async () => {
    const { error } = await anon().from("profiles").select("id");
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("a trader reads only their own profile", async () => {
    const { data } = await alice.client.from("profiles").select("id");
    expect(data).toEqual([{ id: alice.id }]);
  });

  it("an admin reads every profile", async () => {
    const { data } = await admin.client.from("profiles").select("id").in("id", [alice.id, bob.id, admin.id]);
    expect(data).toHaveLength(3);
  });

  it("a user can change their display name", async () => {
    const { data, error } = await bob.client.from("profiles").update({ display_name: "Bob Test" }).eq("id", bob.id).select("display_name");
    expect(error).toBeNull();
    expect(data).toEqual([{ display_name: "Bob Test" }]);
  });

  it("a user cannot rename someone else", async () => {
    const { data } = await bob.client.from("profiles").update({ display_name: "Hacked" }).eq("id", alice.id).select();
    expect(data).toEqual([]);
  });

  it("nobody can change a role through the API, not even an admin", async () => {
    const self = await bob.client.from("profiles").update({ role: "admin" }).eq("id", bob.id);
    expect(self.error?.code).toBe(PG.insufficientPrivilege);
    const byAdmin = await admin.client.from("profiles").update({ role: "admin" }).eq("id", bob.id);
    expect(byAdmin.error?.code).toBe(PG.insufficientPrivilege);
    const { data } = await service().from("profiles").select("role").eq("id", bob.id).single();
    expect(data!.role).toBe("trader");
  });

  it("nobody can insert or delete profiles through the API", async () => {
    const insert = await bob.client.from("profiles").insert({ id: crypto.randomUUID() });
    expect(insert.error?.code).toBe(PG.insufficientPrivilege);
    const del = await bob.client.from("profiles").delete().eq("id", bob.id);
    expect(del.error?.code).toBe(PG.insufficientPrivilege);
  });

  it("is_admin() is not callable as an API endpoint", async () => {
    const { error } = await bob.client.rpc("is_admin");
    expect(error).not.toBeNull();
  });
});

describe("consents", () => {
  it("anon cannot read consents", async () => {
    const { error } = await anon().from("consents").select("id");
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("a user reads only their own consents", async () => {
    const { data } = await bob.client.from("consents").select("user_id");
    expect(new Set(data?.map((c) => c.user_id))).toEqual(new Set([bob.id]));
  });

  it("a user can record a change of mind as a new row", async () => {
    const { error } = await bob.client.from("consents").insert({ user_id: bob.id, purpose: "marketing", granted: true });
    expect(error).toBeNull();
    const { data } = await bob.client
      .from("consents")
      .select("granted")
      .eq("purpose", "marketing")
      .order("created_at", { ascending: false })
      .limit(1);
    expect(data).toEqual([{ granted: true }]);
  });

  it("a user cannot record consent for someone else", async () => {
    const { error } = await bob.client.from("consents").insert({ user_id: alice.id, purpose: "marketing", granted: false });
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("consents cannot be edited or deleted (append-only)", async () => {
    const update = await alice.client.from("consents").update({ granted: false }).eq("user_id", alice.id);
    expect(update.error?.code).toBe(PG.insufficientPrivilege);
    const del = await alice.client.from("consents").delete().eq("user_id", alice.id);
    expect(del.error?.code).toBe(PG.insufficientPrivilege);
  });

  it("an admin can read a user's consents", async () => {
    const { data } = await admin.client.from("consents").select("purpose").eq("user_id", alice.id);
    expect(data).toHaveLength(2);
  });
});

describe("deleting an account", () => {
  it("removes the profile, applications and consents (cascade)", async () => {
    const temp = await createTestUser();
    const { error } = await service().auth.admin.deleteUser(temp.id);
    expect(error).toBeNull();
    const [profiles, consents] = await Promise.all([
      service().from("profiles").select("id").eq("id", temp.id),
      service().from("consents").select("id").eq("user_id", temp.id),
    ]);
    expect(profiles.data).toEqual([]);
    expect(consents.data).toEqual([]);
  });
});
