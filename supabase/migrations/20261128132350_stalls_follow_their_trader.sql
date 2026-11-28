-- Deleting an account removes everything of that person (NFR-04), including
-- their stall on the map: a trader's business name is often their own name.
-- (Decided with Vlad, 28 Nov; until now the stall stayed with trader_id null.)
--
-- And whenever a stall goes, for any reason, its plot becomes free again, so
-- the map never shows an "occupied" plot without a stall.

alter table public.stalls drop constraint stalls_trader_id_fkey;
alter table public.stalls
  add constraint stalls_trader_id_fkey foreign key (trader_id)
  references public.profiles (id) on delete cascade;

-- SECURITY DEFINER: the delete may come from a cascade started by the Auth
-- service (deleting the user), whose role has no rights on public.plots.
-- It only ever frees the plot of the row being deleted.
create function private.free_plot_of_deleted_stall()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.plots set status = 'free' where id = old.plot_id and status = 'occupied';
  return old;
end;
$$;
revoke execute on function private.free_plot_of_deleted_stall() from public, anon, authenticated;

create trigger free_plot_after_stall_delete
  after delete on public.stalls
  for each row execute function private.free_plot_of_deleted_stall();
