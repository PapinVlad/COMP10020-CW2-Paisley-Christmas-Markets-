-- One UPDATE policy on stalls instead of two permissive ones (Supabase advisor:
-- multiple_permissive_policies: each would be evaluated for every row).
drop policy "Admins can edit stalls" on public.stalls;
drop policy "Traders edit their own stall" on public.stalls;

create policy "Admins edit any stall; traders their own" on public.stalls
  for update to authenticated
  using ((select private.is_admin()) or trader_id = (select auth.uid()))
  with check ((select private.is_admin()) or trader_id = (select auth.uid()));
