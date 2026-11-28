-- Markthalle schema: one platform, many seasonal markets.
-- Everything a market owns is scoped by market_id; that is the generic pattern.
--
-- The CHECK constraints mirror the zod schemas in lib/data/schemas.ts, so bad
-- data is rejected by the database even when the client is bypassed.
-- Access to rows is controlled by RLS (next migration); this file only creates
-- the tables and grants each API role the privileges it may ever need.

create schema if not exists private;
comment on schema private is 'Helpers used by constraints, RLS policies and triggers. Not exposed through the Data API.';

-- Functions created in private are not executable by everyone by default.
alter default privileges in schema private revoke execute on functions from public;
grant usage on schema private to anon, authenticated, service_role;

-- A list of short text items: between min_items and max_items entries,
-- none blank, none longer than max_len. Used for products text[].
create function private.is_text_list(items text[], min_items int, max_items int, max_len int)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select items is not null
    and cardinality(items) between min_items and max_items
    and not exists (
      select 1 from unnest(items) as t(item)
      where item is null or btrim(item) = '' or char_length(item) > max_len
    );
$$;
grant execute on function private.is_text_list(text[], int, int, int) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- markets: one row per market. Its texts, dates, hours and theme come from here,
-- so a second market is a second row, not new code.
-- ---------------------------------------------------------------------------
create table public.markets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (
      char_length(slug) between 2 and 40
      and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      -- mirrors RESERVED_SLUGS in lib/markets/slug.ts: top-level shared routes
      and slug not in ('accessibility', 'account', 'admin', 'api', 'auth', 'login', 'privacy', 'styleguide', 'trader')
    ),
  name text not null check (btrim(name) <> '' and char_length(name) <= 80),
  tagline text not null default '' check (char_length(tagline) <= 140),
  description text not null default '' check (char_length(description) <= 400),
  hero_title text not null check (btrim(hero_title) <> '' and char_length(hero_title) <= 80),
  hero_subtitle text not null default '' check (char_length(hero_subtitle) <= 160),
  -- paragraphs separated by a blank line
  about text not null default '' check (char_length(about) <= 2000),
  -- fact cards: [{ "title": "...", "text": "..." }], at most 3
  highlights jsonb not null default '[]'
    check (jsonb_typeof(highlights) = 'array' and jsonb_array_length(highlights) <= 3),
  venue_name text not null check (btrim(venue_name) <> '' and char_length(venue_name) <= 80),
  address text not null check (btrim(address) <> '' and char_length(address) <= 160),
  travel_info text not null default '' check (char_length(travel_info) <= 1000),
  accessibility_info text not null default '' check (char_length(accessibility_info) <= 1000),
  starts_on date not null,
  ends_on date not null,
  timezone text not null default 'Europe/London' check (btrim(timezone) <> ''),
  -- { "weekly": { "mon": [{ "opens": "12:00", "closes": "20:00" }], ... }, "exceptions": [...] }
  opening_hours jsonb not null
    check (
      jsonb_typeof(opening_hours) = 'object'
      and jsonb_typeof(opening_hours -> 'weekly') = 'object'
      and jsonb_typeof(opening_hours -> 'exceptions') = 'array'
    ),
  -- { "palette": { token: "#rrggbb" }, "tileset": "classic", "font": "jacquard" }
  theme jsonb not null default '{"palette": {}, "tileset": "classic", "font": "jacquard"}'
    check (jsonb_typeof(theme) = 'object' and jsonb_typeof(theme -> 'palette') = 'object'),
  map_cols smallint not null check (map_cols between 4 and 32),
  map_rows smallint not null check (map_rows between 4 and 32),
  -- what the /traders page says: intro, reasons, plot_types, rules
  trader_info jsonb not null
    check (
      jsonb_typeof(trader_info) = 'object'
      and jsonb_typeof(trader_info -> 'reasons') = 'array'
      and jsonb_typeof(trader_info -> 'plot_types') = 'array'
      and jsonb_typeof(trader_info -> 'rules') = 'array'
    ),
  created_at timestamptz not null default now(),
  constraint markets_dates_check check (starts_on <= ends_on)
);
comment on table public.markets is 'One row per seasonal market: content, dates, opening hours, theme and map size.';

-- ---------------------------------------------------------------------------
-- profiles: one per auth user (created by a trigger on sign-up).
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or (btrim(display_name) <> '' and char_length(display_name) <= 80)),
  role text not null default 'trader' check (role in ('trader', 'admin')),
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'Application data for each auth user. role decides trader or admin rights (checked by private.is_admin()).';

-- ---------------------------------------------------------------------------
-- plots: the cells of the market map a hut can stand on.
-- ---------------------------------------------------------------------------
create table public.plots (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  code text not null check (code ~ '^[A-Z][0-9]{1,2}$'),
  col smallint not null check (col >= 0),
  "row" smallint not null check ("row" >= 0),
  width smallint not null default 1 check (width between 1 and 4),
  height smallint not null default 1 check (height between 1 and 4),
  stall_type text not null default 'hut' check (stall_type in ('hut')),
  status text not null default 'free' check (status in ('free', 'occupied', 'unavailable')),
  created_at timestamptz not null default now(),
  constraint plots_market_code_key unique (market_id, code),
  -- lets stalls and applications reference (plot, market) together, so a row
  -- can never point at a plot of another market
  constraint plots_id_market_key unique (id, market_id)
);
comment on table public.plots is 'Map cells a hut can stand on. status: free (open for applications), occupied (has a stall) or unavailable.';

-- ---------------------------------------------------------------------------
-- stalls: an occupied plot and what it sells. At most one stall per plot.
-- ---------------------------------------------------------------------------
create table public.stalls (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  plot_id uuid not null,
  -- the trader's account, if they have one; the listing stays if they delete it
  trader_id uuid references public.profiles (id) on delete set null,
  slug text not null check (char_length(slug) between 1 and 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> '' and char_length(name) <= 80),
  category text not null check (category in ('food', 'drinks', 'crafts', 'gifts')),
  description text not null default '' check (char_length(description) <= 400),
  products text[] not null check (private.is_text_list(products, 1, 12, 60)),
  image_path text check (image_path is null or char_length(image_path) <= 300),
  created_at timestamptz not null default now(),
  constraint stalls_plot_id_key unique (plot_id),
  constraint stalls_market_slug_key unique (market_id, slug),
  constraint stalls_plot_market_fkey foreign key (plot_id, market_id)
    references public.plots (id, market_id) on delete cascade
);
comment on table public.stalls is 'A trader''s hut on a plot: name, category, description and products. One per plot.';
create index stalls_trader_id_idx on public.stalls (trader_id);

-- ---------------------------------------------------------------------------
-- faqs
-- ---------------------------------------------------------------------------
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  audience text not null check (audience in ('visitor', 'trader')),
  question text not null check (btrim(question) <> '' and char_length(question) <= 200),
  answer text not null check (btrim(answer) <> '' and char_length(answer) <= 1500),
  sort_order integer not null default 0,
  -- shown in the FAQ preview on the home page
  featured boolean not null default false,
  created_at timestamptz not null default now()
);
create index faqs_market_audience_order_idx on public.faqs (market_id, audience, sort_order);

-- ---------------------------------------------------------------------------
-- events: what's on (music, workshops, Santa's visits)
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  title text not null check (btrim(title) <> '' and char_length(title) <= 100),
  description text not null default '' check (char_length(description) <= 600),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location_note text not null default '' check (char_length(location_note) <= 120),
  created_at timestamptz not null default now(),
  constraint events_times_check check (starts_at < ends_at)
);
create index events_market_starts_idx on public.events (market_id, starts_at);

-- ---------------------------------------------------------------------------
-- applications: a trader asks for one free plot.
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets (id) on delete cascade,
  plot_id uuid not null,
  applicant_id uuid not null references public.profiles (id) on delete cascade,
  business_name text not null check (btrim(business_name) <> '' and char_length(business_name) <= 80),
  contact_name text not null check (btrim(contact_name) <> '' and char_length(contact_name) <= 80),
  email text not null check (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone text not null check (phone ~ '^\+?[0-9(][0-9 ()-]{5,18}[0-9]$'),
  category text not null check (category in ('food', 'drinks', 'crafts', 'gifts')),
  products text[] not null check (private.is_text_list(products, 1, 12, 60)),
  description text not null default '' check (char_length(description) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  admin_note text check (admin_note is null or char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  constraint applications_plot_market_fkey foreign key (plot_id, market_id)
    references public.plots (id, market_id) on delete cascade,
  -- approved and rejected applications carry a decision time; pending and withdrawn ones do not
  constraint applications_decision_check check (
    (status in ('approved', 'rejected')) = (decided_at is not null)
    and (status in ('approved', 'rejected') or decided_by is null)
  )
);
comment on table public.applications is 'A trader''s application for one plot. Decided by an admin (approved or rejected) or withdrawn by the trader.';
create index applications_applicant_id_idx on public.applications (applicant_id);
create index applications_plot_id_idx on public.applications (plot_id);
create index applications_market_status_idx on public.applications (market_id, status, created_at);
create index applications_decided_by_idx on public.applications (decided_by);
-- a trader can have only one pending application for the same plot
create unique index applications_one_pending_per_plot_idx
  on public.applications (plot_id, applicant_id) where status = 'pending';

-- ---------------------------------------------------------------------------
-- consents: an append-only record of what the user agreed to, and when.
-- A change of mind is a new row; the newest row per purpose is the current state.
-- ---------------------------------------------------------------------------
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  purpose text not null check (purpose in ('privacy_policy', 'marketing')),
  granted boolean not null,
  created_at timestamptz not null default now()
);
create index consents_user_purpose_idx on public.consents (user_id, purpose, created_at desc);

-- ---------------------------------------------------------------------------
-- Grants. New tables are not exposed to the Data API automatically
-- (Supabase change of 2026), so every privilege is explicit. Start from zero,
-- then grant only what some RLS policy can ever allow. RLS (next migration)
-- decides which rows.
-- ---------------------------------------------------------------------------
revoke all on public.markets, public.profiles, public.plots, public.stalls,
  public.faqs, public.events, public.applications, public.consents
  from anon, authenticated;

-- public market content: everyone reads, admins write
grant select on public.markets, public.plots, public.stalls, public.faqs, public.events to anon;
grant select, insert, update, delete on public.markets, public.plots, public.stalls, public.faqs, public.events
  to authenticated;

-- applications: traders insert and withdraw; admins decide. Only the decision
-- columns can ever be updated, so an applicant's answers are never rewritten.
grant select, insert, delete on public.applications to authenticated;
grant update (status, admin_note, decided_at, decided_by) on public.applications to authenticated;

-- profiles: a user may rename themselves, never change their role
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- consents: append-only
grant select, insert on public.consents to authenticated;

-- service_role (server-only secret key) bypasses RLS: account deletion and tests
grant all on public.markets, public.profiles, public.plots, public.stalls,
  public.faqs, public.events, public.applications, public.consents
  to service_role;
