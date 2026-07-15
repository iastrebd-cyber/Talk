-- handle_new_invite() matched profiles against the raw, un-normalized email.
--
-- Both invite triggers are BEFORE INSERT, and Postgres fires same-kind triggers
-- in alphabetical order by name: on_invite_created runs before
-- trg_invites_lowercase. So the back-fill compared e.g. 'Foo@Bar.com' against
-- profiles.email, which is always lowercase, found nothing, and silently left
-- claimed_at null -- after which trg_invites_lowercase normalized the row, so
-- the stored invite looked correct while the student stayed group-less in
-- PendingAccess forever.
--
-- The app lowercases before insert (AdminStudentsScreen.createInvite), so this
-- only bites invites created from Studio or raw SQL -- exactly how groups and
-- rosters are meant to be managed. Normalize inside the function instead of
-- depending on trigger firing order.

create or replace function public.handle_new_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matched public.profiles%rowtype;
begin
  new.email := lower(trim(new.email));

  update public.profiles p
     set group_id  = new.group_id,
         level     = coalesce(new.level, p.level),
         full_name = coalesce(p.full_name, new.full_name)
   where p.email = new.email
     and p.role = 'student'
     and p.group_id is null
  returning p.* into matched;

  if matched.id is not null then
    new.claimed_at := now();
    new.claimed_by := matched.id;
  end if;

  return new;
end;
$$;

-- create or replace restores the default PUBLIC execute grant; re-revoke (0003).
revoke execute on function public.handle_new_invite() from anon, authenticated, public;
