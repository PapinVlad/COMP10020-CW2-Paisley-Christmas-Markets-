// Creates (or resets) the demo accounts listed in README:
//   one admin (organiser) and one trader. Run with `npm run db:demo-accounts`.
//
// Uses the secret key from .env.local, so it only runs on a developer machine.
// Safe to run again: an existing account gets its password, name and role reset.
// The people are fictional; the addresses use the reserved example.com domain.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// The same list feeds the "Demo accounts" box on /login (lib/auth/demo-accounts.json).
const demoAccounts = JSON.parse(readFileSync(new URL("../lib/auth/demo-accounts.json", import.meta.url), "utf8"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set (.env.local).");
  process.exit(1);
}
const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email === email);
    if (user || data.users.length < 200) return user ?? null;
  }
}

for (const account of demoAccounts) {
  const metadata = { display_name: account.displayName, consents: { privacy_policy: true, marketing: false } };
  let user = await findUser(account.email);
  if (user) {
    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      password: account.password,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (error) throw error;
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: account.email,
      password: account.password,
      email_confirm: true,
      user_metadata: metadata,
    });
    if (error) throw error;
    user = data.user;
  }
  // The role can only be set with the secret key: it is not updatable through the API.
  const { error } = await supabase
    .from("profiles")
    .update({ role: account.role, display_name: account.displayName })
    .eq("id", user.id);
  if (error) throw error;
  console.log(`${account.role.padEnd(6)} ${account.email}`);
}
