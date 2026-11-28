-- "My stall" (Should): an approved trader keeps their stall's description and
-- products up to date. Nothing else of the stall is theirs to change: its name,
-- category, plot and slug come from the organiser's approval.
--
-- Column grants narrow every update of a stall, by anyone signed in, to these two
-- columns (no screen updates any other column; approve_application inserts).
-- RLS then decides whose rows: an admin any, a trader only their own.

revoke update on public.stalls from authenticated;
grant update (description, products) on public.stalls to authenticated;

create policy "Traders edit their own stall" on public.stalls
  for update to authenticated
  using (trader_id = (select auth.uid()))
  with check (trader_id = (select auth.uid()));
