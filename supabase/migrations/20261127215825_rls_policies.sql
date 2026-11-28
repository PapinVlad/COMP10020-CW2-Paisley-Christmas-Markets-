-- Row Level Security for every table, with explicit policies.
--
-- Roles:
--   anon           visitors, signed out: read public market content only
--   authenticated  signed-in users; profiles.role says trader or admin
--   service_role   server-only secret key: bypasses RLS (account deletion, tests)
--
-- Policies call auth.uid() and private.is_admin() inside (select ...), so
-- Postgres evaluates them once per statement, not once per row.

-- ---------------------------------------------------------------------------
-- is_admin(): is the signed-in user an admin?
--
-- SECURITY DEFINER so it can read profiles.role without going through the
-- profiles policies (which themselves call is_admin(): invoker rights would
-- recurse). It only ever looks at the caller's own row, lives in the private
-- schema (not exposed as an API endpoint) and only authenticated may call it.
-- ---------------------------------------------------------------------------
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

alter table public.markets enable row level security;
alter table public.profiles enable row level security;
alter table public.plots enable row level security;
alter table public.stalls enable row level security;
alter table public.faqs enable row level security;
alter table public.events enable row level security;
alter table public.applications enable row level security;
alter table public.consents enable row level security;

-- ---------------------------------------------------------------------------
-- Public market content: markets, plots, stalls, faqs, events.
-- Anyone reads; only admins insert, update and delete.
-- ---------------------------------------------------------------------------
create policy "Anyone can read markets" on public.markets
  for select to anon, authenticated using (true);
create policy "Admins can add markets" on public.markets
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins can edit markets" on public.markets
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete markets" on public.markets
  for delete to authenticated using ((select private.is_admin()));

create policy "Anyone can read plots" on public.plots
  for select to anon, authenticated using (true);
create policy "Admins can add plots" on public.plots
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins can edit plots" on public.plots
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete plots" on public.plots
  for delete to authenticated using ((select private.is_admin()));

create policy "Anyone can read stalls" on public.stalls
  for select to anon, authenticated using (true);
create policy "Admins can add stalls" on public.stalls
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins can edit stalls" on public.stalls
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete stalls" on public.stalls
  for delete to authenticated using ((select private.is_admin()));

create policy "Anyone can read faqs" on public.faqs
  for select to anon, authenticated using (true);
create policy "Admins can add faqs" on public.faqs
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins can edit faqs" on public.faqs
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete faqs" on public.faqs
  for delete to authenticated using ((select private.is_admin()));

create policy "Anyone can read events" on public.events
  for select to anon, authenticated using (true);
create policy "Admins can add events" on public.events
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins can edit events" on public.events
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins can delete events" on public.events
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- profiles: a user reads and renames their own row; admins read all rows
-- (to show who applied and who decided). Rows are created by the sign-up
-- trigger and deleted with the auth user, so there are no insert or delete
-- policies. The role column is not updatable through the API at all (grants).
-- ---------------------------------------------------------------------------
create policy "Users read their own profile; admins read all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- applications
--   trader: applies for a free plot as themselves, reads their own, withdraws
--           their own while it is pending
--   admin:  reads, decides and deletes any application
-- ---------------------------------------------------------------------------
create policy "Traders read their own applications; admins read all" on public.applications
  for select to authenticated
  using (applicant_id = (select auth.uid()) or (select private.is_admin()));

create policy "Traders apply for a free plot" on public.applications
  for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'pending'
    and admin_note is null
    and decided_at is null
    and decided_by is null
    and exists (
      select 1 from public.plots p
      where p.id = plot_id and p.market_id = applications.market_id and p.status = 'free'
    )
  );

-- Only status, admin_note, decided_at and decided_by are updatable (grants).
-- A trader may only move their own pending application to withdrawn, leaving
-- the decision fields empty; an admin may make any change the constraints allow.
create policy "Traders withdraw their own pending applications; admins decide" on public.applications
  for update to authenticated
  using (
    (select private.is_admin())
    or (applicant_id = (select auth.uid()) and status = 'pending')
  )
  with check (
    (select private.is_admin())
    or (
      applicant_id = (select auth.uid())
      and status = 'withdrawn'
      and admin_note is null
      and decided_at is null
      and decided_by is null
    )
  );

create policy "Admins delete applications" on public.applications
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- consents: append-only. A user records and reads their own; admins can read
-- them (proof of consent). Nobody edits or deletes a consent through the API;
-- rows go with the account (on delete cascade).
-- ---------------------------------------------------------------------------
create policy "Users read their own consents; admins read all" on public.consents
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "Users record their own consents" on public.consents
  for insert to authenticated
  with check (user_id = (select auth.uid()));
