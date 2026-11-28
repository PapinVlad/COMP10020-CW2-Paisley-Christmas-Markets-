// Writes supabase/seed.sql from mock/db.json. Run with `npm run db:seed:build`.
import { readFileSync, writeFileSync } from "node:fs";
import { buildSeedSql } from "./seed-sql.mjs";

const db = JSON.parse(readFileSync(new URL("../mock/db.json", import.meta.url), "utf8"));
const out = new URL("../supabase/seed.sql", import.meta.url);
writeFileSync(out, buildSeedSql(db));
console.log(`Wrote ${out.pathname}`);
