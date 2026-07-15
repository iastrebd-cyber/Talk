-- Closes the security-linter warnings left by 0001.

-- The three trigger functions are reachable as /rest/v1/rpc/<name> because
-- EXECUTE defaults to PUBLIC. Postgres refuses to invoke a trigger function
-- directly ("trigger functions can only be called as triggers"), so this is
-- API-surface hygiene rather than a live hole — but two of them are
-- SECURITY DEFINER and should not be advertised at all.
--
-- Firing a trigger does not re-check EXECUTE on the function; the privilege is
-- only checked by CREATE TRIGGER. Revoking here therefore leaves signup intact.
revoke execute on function public.handle_new_user()        from anon, authenticated, public;
revoke execute on function public.handle_new_invite()      from anon, authenticated, public;
revoke execute on function public.lowercase_invite_email() from anon, authenticated, public;

-- Unlike its two siblings, this one never had search_path pinned, so unqualified
-- names would resolve against the caller's search_path.
create or replace function public.lowercase_invite_email()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

-- create or replace restores the default PUBLIC grant.
revoke execute on function public.lowercase_invite_email() from anon, authenticated, public;
