-- Deciding applications, each in one transaction.
--
-- approve_application(id, note):
--   creates the stall from the application, marks the plot occupied, approves
--   the application, and rejects every other pending application for that plot,
--   recording decided_by and decided_at on all of them. Running it again on an
--   approved application returns the same stall and changes nothing.
-- reject_application(id, note): rejects one pending application with a note.
--
-- Both are SECURITY INVOKER: they run with the caller's rights, so RLS and the
-- column grants still apply, and they also check private.is_admin() themselves
-- to give a clear error. A trader calling them gets 42501.

-- A URL-safe slug from a business name: "Hans's Glühwein Hütte" -> "hanss-gluhwein-hutte".
create function private.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(
      left(
        trim(both '-' from regexp_replace(
          translate(lower(coalesce(value, '')), 'äöüßéèêëàáâãåíìîïóòôõúùûñçæø''’', 'aouseeeeaaaaaiiiioooouuuncao'),
          '[^a-z0-9]+', '-', 'g'
        )),
        60
      ),
      ''
    ),
    'stall'
  );
$$;
grant execute on function private.slugify(text) to authenticated, service_role;

create function public.approve_application(application_id uuid, note text default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  app public.applications;
  new_stall_id uuid;
  base text;
  candidate text;
  n integer := 1;
  decided timestamptz := now();
begin
  if not (select private.is_admin()) then
    raise exception 'Only an organiser can approve applications' using errcode = '42501';
  end if;

  -- Lock the application, so two organisers cannot approve it at the same moment.
  select * into app from public.applications where id = application_id for update;
  if not found then
    raise exception 'Application not found' using errcode = 'P0002';
  end if;

  -- Idempotent: approving an approved application returns its stall.
  if app.status = 'approved' then
    select id into new_stall_id from public.stalls where plot_id = app.plot_id;
    return new_stall_id;
  end if;
  if app.status <> 'pending' then
    raise exception 'Only a pending application can be approved; this one is %', app.status using errcode = '22023';
  end if;

  -- The plot must still be free (locked too, against a parallel approval for another application).
  perform 1 from public.plots where id = app.plot_id and status = 'free' for update;
  if not found then
    raise exception 'The plot is no longer free' using errcode = '22023';
  end if;

  -- A slug unique within the market: name, name-2, name-3, ...
  base := private.slugify(app.business_name);
  candidate := base;
  while exists (select 1 from public.stalls where market_id = app.market_id and slug = candidate) loop
    n := n + 1;
    candidate := left(base, 56) || '-' || n;
  end loop;

  insert into public.stalls (market_id, plot_id, trader_id, slug, name, category, description, products)
  values (app.market_id, app.plot_id, app.applicant_id, candidate, app.business_name, app.category,
          left(app.description, 400), app.products)
  returning id into new_stall_id;

  update public.plots set status = 'occupied' where id = app.plot_id;

  update public.applications
  set status = 'approved', admin_note = nullif(btrim(note), ''), decided_at = decided, decided_by = (select auth.uid())
  where id = application_id;

  update public.applications
  set status = 'rejected',
      admin_note = 'Another application for this plot was approved.',
      decided_at = decided,
      decided_by = (select auth.uid())
  where plot_id = app.plot_id and status = 'pending' and id <> application_id;

  return new_stall_id;
end;
$$;

create function public.reject_application(application_id uuid, note text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an organiser can reject applications' using errcode = '42501';
  end if;
  if nullif(btrim(note), '') is null then
    raise exception 'Say why the application is not accepted' using errcode = '22023';
  end if;

  update public.applications
  set status = 'rejected', admin_note = btrim(note), decided_at = now(), decided_by = (select auth.uid())
  where id = application_id and status = 'pending';
  if not found then
    raise exception 'Only a pending application can be rejected' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.approve_application(uuid, text) from public, anon;
revoke execute on function public.reject_application(uuid, text) from public, anon;
grant execute on function public.approve_application(uuid, text) to authenticated, service_role;
grant execute on function public.reject_application(uuid, text) to authenticated, service_role;
