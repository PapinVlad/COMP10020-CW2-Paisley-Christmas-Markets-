import { z } from "zod";
import { marketSlugSchema } from "@/lib/markets/slug";
import { stallCategories } from "@/lib/theme/categories";
import { palette } from "@/lib/theme/palette";

/*
 * Row schemas: the shape of each table as stored (snake_case), the same for the
 * mock API (Iteration 1) and Supabase (Iteration 2). Every row is validated on
 * the way in, then mapped to the camelCase domain types the app uses.
 * The constraints here are mirrored by CHECK constraints in the database.
 */

const isoDate = z.iso.date(); // "2026-12-05"
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM (24h)");
const hex = z.string().regex(/^#[0-9a-f]{6}$/i, "Expected #rrggbb");
const nonEmpty = z.string().trim().min(1);

const timeRange = z
  .object({ opens: clock, closes: clock })
  .refine((r) => r.opens < r.closes, { message: "A range must close after it opens" });

export const weekdays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof weekdays)[number];

const dayHours = z.array(timeRange).max(3);

export const openingHoursSchema = z.object({
  weekly: z.object(Object.fromEntries(weekdays.map((d) => [d, dayHours])) as Record<Weekday, typeof dayHours>),
  exceptions: z
    .array(z.object({ date: isoDate, hours: dayHours, note: z.string().max(120).optional() }))
    .max(60),
});

const paletteTokens = palette.map((c) => c.token) as [string, ...string[]];

export const themeSchema = z.object({
  /** Overrides for the default palette, by token. Unknown tokens are rejected. */
  palette: z.partialRecord(z.enum(paletteTokens), hex),
  tileset: z.enum(["classic"]),
  font: z.enum(["jacquard"]),
});

/**
 * What a market tells traders on its /traders page. Fees are display text set by
 * the organiser ("£1,450 for the season"): the platform takes no payments.
 */
export const traderInfoSchema = z.object({
  intro: z.string().max(600),
  reasons: z.array(z.object({ title: nonEmpty.max(40), text: nonEmpty.max(200) })).max(4),
  plot_types: z
    .array(
      z.object({
        name: nonEmpty.max(40),
        size: nonEmpty.max(40),
        fee: nonEmpty.max(60),
        includes: z.array(nonEmpty.max(80)).max(6),
      }),
    )
    .max(4),
  rules: z.array(nonEmpty.max(200)).max(12),
});

/** Every column of a market, without the cross-field rules (forms pick from it). */
export const marketFieldsSchema = z.object({
    id: nonEmpty,
    slug: marketSlugSchema,
    name: nonEmpty.max(80),
    tagline: z.string().max(140),
    description: z.string().max(400),
    hero_title: nonEmpty.max(80),
    hero_subtitle: z.string().max(160),
    about: z.string().max(2000),
    highlights: z.array(z.object({ title: nonEmpty.max(40), text: nonEmpty.max(140) })).max(3),
    venue_name: nonEmpty.max(80),
    address: nonEmpty.max(160),
    travel_info: z.string().max(1000),
    accessibility_info: z.string().max(1000),
    starts_on: isoDate,
    ends_on: isoDate,
    timezone: nonEmpty,
    opening_hours: openingHoursSchema,
    theme: themeSchema,
    map_cols: z.int().min(4).max(32),
    map_rows: z.int().min(4).max(32),
    trader_info: traderInfoSchema,
});

export const marketRowSchema = marketFieldsSchema.refine((m) => m.starts_on <= m.ends_on, {
  message: "The market must end on or after its start date",
});

export const plotStatuses = ["free", "occupied", "unavailable"] as const;

export const plotRowSchema = z.object({
  id: nonEmpty,
  market_id: nonEmpty,
  code: z.string().regex(/^[A-Z][0-9]{1,2}$/, "Plot codes look like A7"),
  col: z.int().min(0),
  row: z.int().min(0),
  width: z.int().min(1).max(4),
  height: z.int().min(1).max(4),
  stall_type: z.enum(["hut"]),
  status: z.enum(plotStatuses),
});

export const stallRowSchema = z.object({
  id: nonEmpty,
  market_id: nonEmpty,
  plot_id: nonEmpty,
  trader_id: z.string().nullable(),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: nonEmpty.max(80),
  category: z.enum(stallCategories),
  description: z.string().max(400),
  products: z.array(nonEmpty.max(60)).min(1).max(12),
  image_path: z.string().nullable(),
});

export const faqRowSchema = z.object({
  id: nonEmpty,
  market_id: nonEmpty,
  audience: z.enum(["visitor", "trader"]),
  question: nonEmpty.max(200),
  answer: nonEmpty.max(1500),
  sort_order: z.int(),
  featured: z.boolean(),
});

export const eventRowSchema = z
  .object({
    id: nonEmpty,
    market_id: nonEmpty,
    title: nonEmpty.max(100),
    description: z.string().max(600),
    starts_at: z.iso.datetime({ offset: true }),
    ends_at: z.iso.datetime({ offset: true }),
    location_note: z.string().max(120),
  })
  .refine((e) => e.starts_at < e.ends_at, { message: "An event must end after it starts" });

export type MarketRow = z.infer<typeof marketRowSchema>;
export type PlotRow = z.infer<typeof plotRowSchema>;
export type StallRow = z.infer<typeof stallRowSchema>;
export type FaqRow = z.infer<typeof faqRowSchema>;
export type EventRow = z.infer<typeof eventRowSchema>;
export type OpeningHours = z.infer<typeof openingHoursSchema>;
export type MarketTheme = z.infer<typeof themeSchema>;
