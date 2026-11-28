// Turns the mock API data (mock/db.json) into SQL for supabase/seed.sql, so the
// mock and the database hold exactly the same demo content.
//
// - Mock ids ("mkt-paisley") become stable UUIDs: the same mock id always gives
//   the same UUID, so re-running the seed updates rows instead of duplicating them.
// - Each table is an upsert on id: running the seed again resets demo content.
//   It never touches users, profiles, applications or consents.

import { createHash } from "node:crypto";

/** Tables in foreign-key order, with the columns that hold ids of other seeded rows. */
export const seedTables = [
  { name: "markets", refs: [] },
  { name: "plots", refs: ["market_id"] },
  { name: "stalls", refs: ["market_id", "plot_id"] },
  { name: "faqs", refs: ["market_id"] },
  { name: "events", refs: ["market_id"] },
];

/** Array columns stored as Postgres text[]; every other array or object is jsonb. */
const textArrayColumns = new Set(["products"]);

/** Columns whose names are SQL keywords. */
const quotedColumns = new Set(["row"]);

/** A deterministic, RFC 4122-shaped (version 5 style) UUID for a mock id. */
export function seedUuid(mockId) {
  const hex = createHash("sha1").update(`markthalle-seed:${mockId}`).digest("hex").slice(0, 32).split("");
  hex[12] = "5";
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const h = hex.join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** A SQL string literal: single quotes doubled; no backslash escapes (standard_conforming_strings). */
export function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function sqlValue(column, value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${column}: not a finite number`);
    return String(value);
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") return sqlString(value);
  if (Array.isArray(value) && textArrayColumns.has(column)) {
    return `array[${value.map((v) => sqlString(v)).join(", ")}]::text[]`;
  }
  return `${sqlString(JSON.stringify(value))}::jsonb`;
}

function columnName(column) {
  return quotedColumns.has(column) ? `"${column}"` : column;
}

function upsert(table, rows) {
  if (rows.length === 0) return `-- ${table.name}: no rows\n`;
  const columns = Object.keys(rows[0]);
  for (const row of rows) {
    const keys = Object.keys(row);
    if (keys.length !== columns.length || keys.some((k) => !columns.includes(k))) {
      throw new Error(`${table.name}: every row must have the same columns (row ${row.id})`);
    }
  }
  const idColumns = new Set(["id", ...table.refs]);
  const values = rows.map((row) => {
    const cells = columns.map((c) => (idColumns.has(c) ? sqlString(seedUuid(row[c])) : sqlValue(c, row[c])));
    return `  (${cells.join(", ")})`;
  });
  const updates = columns
    .filter((c) => c !== "id")
    .map((c) => `  ${columnName(c)} = excluded.${columnName(c)}`)
    .join(",\n");
  return [
    `insert into public.${table.name} (${columns.map(columnName).join(", ")})`,
    "values",
    values.join(",\n"),
    "on conflict (id) do update set",
    `${updates};`,
    "",
  ].join("\n");
}

/** The whole seed file as one transaction. */
export function buildSeedSql(db) {
  const parts = seedTables.map((table) => {
    const rows = db[table.name];
    if (!Array.isArray(rows)) throw new Error(`mock data has no "${table.name}" list`);
    return `-- ${table.name} (${rows.length})\n${upsert(table, rows)}`;
  });
  return [
    "-- Demo content for every market. GENERATED from mock/db.json by",
    "-- `npm run db:seed:build`; edit the mock data, not this file.",
    "-- All organisations, traders and people here are fictional.",
    "--",
    "-- Apply to the linked project: npx supabase db query --remote -f supabase/seed.sql",
    "",
    "begin;",
    "",
    ...parts,
    "commit;",
    "",
  ].join("\n");
}
