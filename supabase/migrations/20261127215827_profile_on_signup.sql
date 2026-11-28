-- Every new auth user gets a profile (role trader) and a record of the
-- consents they gave on the sign-up form.
--
-- The sign-up form sends its answers as user metadata:
--   { "display_name": "...", "consents": { "privacy_policy": true, "marketing": false } }
-- Accepting the privacy policy is required (NFR-02): an account without it is
-- refused here, so the rule holds even if someone calls the Auth API directly.
-- The metadata is only read once, at creation, to record what the user said;
-- it is never used to decide what anyone may do (the role lives in profiles).

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  given jsonb := coalesce(new.raw_user_meta_data -> 'consents', '{}'::jsonb);
begin
  if coalesce(given ->> 'privacy_policy', 'false') <> 'true' then
    raise exception 'The privacy policy must be accepted to create an account'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, nullif(btrim(left(new.raw_user_meta_data ->> 'display_name', 80)), ''));

  insert into public.consents (user_id, purpose, granted)
  values
    (new.id, 'privacy_policy', true),
    (new.id, 'marketing', coalesce(given ->> 'marketing', 'false') = 'true');

  return new;
end;
$$;
-- only the trigger runs it
revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();
