-- Aligns a project that already carries the pre-spec-change schema
-- (geo check-in + courses) with 0001_init.sql.
--
-- The live project mvitezlwsluwmfhhogbz was found to have:
--   attendance: id, student_id, class_date, status, location_check   (no marked_by/updated_at)
--   groups:     id, course_id, name                                  (no level/created_at)
--   profiles:   id, email, role, full_name, group_id, level          (no created_at)
--   promos:     id, title, description, discount_code, partner_name  (no active/created_at)
--   courses:    present
--   invites:    absent
--
-- 0001 uses `create table if not exists`, so it is a no-op against those tables.
-- This migration is idempotent and safe to run on a fresh project too (every
-- statement is guarded), so 0001 → 0002 converges to the same schema either way.

-- ─────────────────────────────────────────────────────────────
-- Remove geolocation check-in (removed from the spec entirely)
-- ─────────────────────────────────────────────────────────────

alter table public.attendance drop column if exists location_check;

-- ─────────────────────────────────────────────────────────────
-- Remove the courses model (continuous groups instead)
-- ─────────────────────────────────────────────────────────────

alter table public.groups drop column if exists course_id;
drop table if exists public.courses cascade;

-- ─────────────────────────────────────────────────────────────
-- Backfill columns 0001 expects
-- ─────────────────────────────────────────────────────────────

alter table public.groups     add column if not exists level      text;
alter table public.groups     add column if not exists created_at timestamptz not null default now();

alter table public.profiles   add column if not exists created_at timestamptz not null default now();

alter table public.attendance add column if not exists marked_by  uuid references public.profiles(id);
alter table public.attendance add column if not exists created_at timestamptz not null default now();
alter table public.attendance add column if not exists updated_at timestamptz not null default now();

alter table public.promos     add column if not exists active     boolean not null default true;
alter table public.promos     add column if not exists created_at timestamptz not null default now();

-- ─────────────────────────────────────────────────────────────
-- Constraints
-- ─────────────────────────────────────────────────────────────

-- The admin roster upsert relies on onConflict: 'student_id,class_date'.
-- Match on the indexed column set, not a constraint name, so a differently
-- named pre-existing constraint is not duplicated.
do $$
begin
  if not exists (
    select 1
    from pg_index i
    join pg_class c on c.oid = i.indrelid
    where c.relname = 'attendance'
      and c.relnamespace = 'public'::regnamespace
      and i.indisunique
      and (
        select array_agg(a.attname::text order by a.attname)
        from unnest(i.indkey) as k(attnum)
        join pg_attribute a on a.attrelid = c.oid and a.attnum = k.attnum
      ) = array['class_date','student_id']
  ) then
    alter table public.attendance
      add constraint attendance_student_id_class_date_key unique (student_id, class_date);
  end if;
end $$;

-- profiles.email must be unique: handle_new_user() matches invites by email.
do $$
begin
  if not exists (
    select 1
    from pg_index i
    join pg_class c on c.oid = i.indrelid
    where c.relname = 'profiles'
      and c.relnamespace = 'public'::regnamespace
      and i.indisunique
      and (
        select array_agg(a.attname::text order by a.attname)
        from unnest(i.indkey) as k(attnum)
        join pg_attribute a on a.attrelid = c.oid and a.attnum = k.attnum
      ) = array['email']
  ) then
    alter table public.profiles add constraint profiles_email_key unique (email);
  end if;
end $$;

-- Legacy check constraints may allow a different value set than the app writes.
-- Replace whatever exists on these columns with the canonical definition.
do $$
declare r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    where c.relname = 'attendance'
      and c.relnamespace = 'public'::regnamespace
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%status%'
  loop
    execute format('alter table public.attendance drop constraint %I', r.conname);
  end loop;

  alter table public.attendance
    add constraint attendance_status_check
    check (status in ('present','absent','late','excused'));
end $$;

do $$
declare r record;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    where c.relname = 'profiles'
      and c.relnamespace = 'public'::regnamespace
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', r.conname);
  end loop;

  alter table public.profiles
    add constraint profiles_role_check
    check (role in ('student','admin'));
end $$;

alter table public.profiles alter column role set default 'student';

-- Existing rows predate the lowercase-email invariant that handle_new_user() relies on.
update public.profiles set email = lower(trim(email)) where email <> lower(trim(email));
