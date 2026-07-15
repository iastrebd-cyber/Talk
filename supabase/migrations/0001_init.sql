-- Talk — initial schema (groups, profiles, invites, attendance, promos) + RLS.
-- Continuous groups model: no courses table, no geolocation check-in.

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

create table if not exists public.groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  level      text,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text not null unique,
  full_name  text,
  role       text not null default 'student' check (role in ('student','admin')),
  level      text,
  group_id   uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  full_name  text,
  level      text,
  group_id   uuid references public.groups(id) on delete set null,
  created_by uuid references public.profiles(id),
  claimed_at timestamptz,
  claimed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.attendance (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  class_date date not null,
  status     text not null check (status in ('present','absent','late','excused')),
  marked_by  uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, class_date)
);

create table if not exists public.promos (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text,
  discount_code text,
  partner_name  text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create index if not exists attendance_class_date_idx on public.attendance (class_date);
create index if not exists attendance_student_idx    on public.attendance (student_id);
create index if not exists profiles_group_idx        on public.profiles (group_id);

-- ─────────────────────────────────────────────────────────────
-- Admin check
-- A profiles policy that selects from profiles recurses (42P17).
-- SECURITY DEFINER owned by the table owner bypasses RLS internally.
-- ─────────────────────────────────────────────────────────────

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from anon, public;
grant  execute on function public.is_admin() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Invite flow
-- ─────────────────────────────────────────────────────────────

-- Emails are matched case-insensitively; normalize on write.
create or replace function public.lowercase_invite_email()
returns trigger
language plpgsql
as $$
begin
  new.email := lower(trim(new.email));
  return new;
end;
$$;

drop trigger if exists trg_invites_lowercase on public.invites;
create trigger trg_invites_lowercase
  before insert or update on public.invites
  for each row execute function public.lowercase_invite_email();

-- Student signs in for the first time → build the profile from a pending invite.
-- Must never raise: any exception here breaks auth signup entirely.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.invites%rowtype;
begin
  select * into inv
  from public.invites
  where email = lower(new.email) and claimed_at is null
  limit 1;

  insert into public.profiles (id, email, full_name, level, group_id, role)
  values (new.id, lower(new.email), inv.full_name, inv.level, inv.group_id, 'student')
  on conflict (id) do nothing;

  if inv.id is not null then
    update public.invites
       set claimed_at = now(), claimed_by = new.id
     where id = inv.id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Admin invites an email that already signed in → back-fill the pending profile.
create or replace function public.handle_new_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  matched public.profiles%rowtype;
begin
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

drop trigger if exists on_invite_created on public.invites;
create trigger on_invite_created
  before insert on public.invites
  for each row execute function public.handle_new_invite();

-- ─────────────────────────────────────────────────────────────
-- RLS
-- ─────────────────────────────────────────────────────────────

alter table public.profiles   enable row level security;
alter table public.groups     enable row level security;
alter table public.invites    enable row level security;
alter table public.attendance enable row level security;
alter table public.promos     enable row level security;

-- profiles: own row or admin. Rows are created by the auth trigger only.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- groups: readable by any signed-in user; managed via Studio.
drop policy if exists "groups_select_authenticated" on public.groups;
create policy "groups_select_authenticated" on public.groups
  for select to authenticated using (true);

-- invites: admin only.
drop policy if exists "invites_all_admin" on public.invites;
create policy "invites_all_admin" on public.invites
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- attendance: student reads own; admin reads/writes all.
-- Admin upsert needs insert + update + select policies together.
drop policy if exists "attendance_select_own_or_admin" on public.attendance;
create policy "attendance_select_own_or_admin" on public.attendance
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());

drop policy if exists "attendance_insert_admin" on public.attendance;
create policy "attendance_insert_admin" on public.attendance
  for insert to authenticated with check (public.is_admin());

drop policy if exists "attendance_update_admin" on public.attendance;
create policy "attendance_update_admin" on public.attendance
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "attendance_delete_admin" on public.attendance;
create policy "attendance_delete_admin" on public.attendance
  for delete to authenticated using (public.is_admin());

-- promos: read-only, active rows only; managed via Studio.
drop policy if exists "promos_select_active" on public.promos;
create policy "promos_select_active" on public.promos
  for select to authenticated using (active);
