-- ============================================================================
-- SIGNOVA – Smart Inclusive Classroom
-- Supabase / PostgreSQL schema
--
-- Run this once in the Supabase Dashboard -> SQL Editor (or via the Supabase
-- CLI migration flow). It is idempotent where reasonable: re-running it should
-- not duplicate tables, indexes, triggers or policies. Note that
-- "create table if not exists" does NOT alter an existing table, so if you
-- change a column definition later, write a small follow-up migration instead
-- of only editing this file.
--
-- Security model
--   * Passwords live ONLY in Supabase Auth (auth.users), hashed by Supabase.
--     No app table in this schema stores a password or an auth token.
--   * Every app table has Row Level Security (RLS) enabled. The anon key is
--     safe to expose in the browser ONLY because these policies decide what
--     each signed-in user may read or write.
--   * The service-role key bypasses RLS completely. It belongs in server-only
--     code (Next.js Route Handlers / Server Actions) and must never be sent
--     to the browser.
--   * Public sign-up always creates a STUDENT profile (see the trigger at the
--     bottom). Role is never taken from client-supplied metadata, so nobody
--     can register themselves as a teacher or administrator. An administrator
--     promotes accounts afterwards (see README.md, "First administrator").
--
-- Timezones
--   * All timestamps are timestamptz and are stored in UTC, which is the
--     correct storage format. Display them in Indian Standard Time by
--     converting at read time, e.g.
--       select login_at at time zone 'Asia/Kolkata' as login_at_ist
--       from public.login_activity;
--     or in the app with Intl.DateTimeFormat('en-IN', { timeZone:
--     'Asia/Kolkata', ... }). Do not store naive local times.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enum types
-- ----------------------------------------------------------------------------

do $$
begin
  create type public.user_role as enum ('student', 'teacher', 'administrator');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.lesson_status as enum ('draft', 'published', 'archived');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.progress_status as enum ('not_started', 'in_progress', 'completed');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.announcement_type as enum (
    'info', 'class_starting', 'break_time', 'assignment', 'emergency'
  );
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.sign_category as enum (
    'alphabet', 'numbers', 'classroom_words', 'greetings', 'phrases'
  );
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.session_status as enum ('active', 'logged_out', 'failed', 'expired');
exception
  when duplicate_object then null;
end
$$;

-- Generic updated_at maintenance.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- profiles: one row per Supabase Auth user, created by trigger on sign-up.
-- email is copied here only so admins/teachers can display and search it;
-- auth.users remains the source of truth for identity and credentials.
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null check (char_length(trim(username)) between 3 and 40),
  full_name   text,
  email       text not null,
  role        public.user_role not null default 'student',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));
create index if not exists profiles_role_idx
  on public.profiles (role);
create index if not exists profiles_email_lower_idx
  on public.profiles (lower(email));

-- ----------------------------------------------------------------------------
-- Helper functions
--
-- current_user_role() is SECURITY DEFINER so policies can look up the caller's
-- role without recursively triggering RLS on public.profiles. It only ever
-- returns the role of auth.uid(), i.e. the caller themselves.
-- ----------------------------------------------------------------------------

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_administrator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'administrator', false);
$$;

create or replace function public.is_teacher_or_administrator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('teacher', 'administrator'), false);
$$;

-- Lets the registration form check a username before sign-up without exposing
-- the profiles table to anonymous reads. Returns true only if the name is free.
create or replace function public.username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles
    where lower(username) = lower(trim(candidate))
  );
$$;

grant execute on function public.username_available(text) to anon, authenticated;


drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role changes are administrator-only. Direct SQL in the Supabase SQL Editor
-- and server code using the service-role key run without an end-user JWT
-- (auth.uid() is null) and are allowed, which is how the first administrator
-- is provisioned. A signed-in non-admin can never change any role, including
-- their own.
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_administrator() then
    raise exception 'Only an administrator can change user roles';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_role_change on public.profiles;
create trigger profiles_guard_role_change
  before update of role on public.profiles
  for each row execute function public.guard_profile_role_change();

alter table public.profiles enable row level security;

-- Read: yourself; administrators read everyone; teachers can read student
-- profiles so they can show class progress by name. (This includes student
-- email addresses. If that is too much for your institution, drop the teacher
-- branch and show progress keyed by username only via a server route.)
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select"
  on public.profiles for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_administrator()
    or (public.current_user_role() = 'teacher' and role = 'student')
  );

-- No INSERT policy on purpose: rows are created by the sign-up trigger below,
-- never directly by clients.

-- Update: yourself (role protected by the guard trigger above) or an admin.
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update"
  on public.profiles for update
  to authenticated
  using (id = auth.uid() or public.is_administrator())
  with check (id = auth.uid() or public.is_administrator());

-- Delete: administrators only. Deleting a profile does not delete the
-- Supabase Auth user; remove accounts through the Auth Admin API from server
-- code so both sides stay consistent.
drop policy if exists "profiles_delete" on public.profiles;
create policy "profiles_delete"
  on public.profiles for delete
  to authenticated
  using (public.is_administrator());

-- ----------------------------------------------------------------------------
-- lessons: created by teachers, read by students once published.
-- video_url / image_url point at Supabase Storage (or another host the school
-- controls). subtitle_url points at a WebVTT (.vtt) caption file;
-- subtitle_language is a BCP-47 tag such as 'en' or 'ta'.
-- ----------------------------------------------------------------------------

create table if not exists public.lessons (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(trim(title)) > 0),
  description       text,
  subject           text,
  content           text,
  video_url         text,
  image_url         text,
  subtitle_url      text,
  subtitle_language text not null default 'en',
  status            public.lesson_status not null default 'draft',
  sort_order        integer not null default 0,
  created_by        uuid not null references public.profiles (id) on delete restrict,
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists lessons_status_sort_idx
  on public.lessons (status, sort_order, created_at desc);
create index if not exists lessons_created_by_idx
  on public.lessons (created_by);
create index if not exists lessons_subject_idx
  on public.lessons (subject);

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

alter table public.lessons enable row level security;

-- Read: published lessons for every signed-in user; drafts/archived only for
-- their creator and administrators.
drop policy if exists "lessons_select" on public.lessons;
create policy "lessons_select"
  on public.lessons for select
  to authenticated
  using (
    status = 'published'
    or created_by = auth.uid()
    or public.is_administrator()
  );

-- Create: teachers and administrators, and only as themselves.
drop policy if exists "lessons_insert" on public.lessons;
create policy "lessons_insert"
  on public.lessons for insert
  to authenticated
  with check (
    public.is_teacher_or_administrator()
    and created_by = auth.uid()
  );

-- Update/delete: the creating teacher, or an administrator.
drop policy if exists "lessons_update" on public.lessons;
create policy "lessons_update"
  on public.lessons for update
  to authenticated
  using (created_by = auth.uid() or public.is_administrator())
  with check (created_by = auth.uid() or public.is_administrator());

drop policy if exists "lessons_delete" on public.lessons;
create policy "lessons_delete"
  on public.lessons for delete
  to authenticated
  using (created_by = auth.uid() or public.is_administrator());

-- ----------------------------------------------------------------------------
-- lesson_progress: one row per student per lesson. Powers the student
-- dashboard (progress + recently accessed) and the teacher progress view.
-- ----------------------------------------------------------------------------

create table if not exists public.lesson_progress (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.profiles (id) on delete cascade,
  lesson_id        uuid not null references public.lessons (id) on delete cascade,
  status           public.progress_status not null default 'not_started',
  progress_percent integer not null default 0
                     check (progress_percent between 0 and 100),
  last_accessed_at timestamptz not null default now(),
  completed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (student_id, lesson_id)
);

create index if not exists lesson_progress_student_recent_idx
  on public.lesson_progress (student_id, last_accessed_at desc);
create index if not exists lesson_progress_lesson_idx
  on public.lesson_progress (lesson_id);

drop trigger if exists lesson_progress_set_updated_at on public.lesson_progress;
create trigger lesson_progress_set_updated_at
  before update on public.lesson_progress
  for each row execute function public.set_updated_at();

alter table public.lesson_progress enable row level security;

-- Read: students see only their own progress; teachers and administrators
-- can read class progress.
drop policy if exists "lesson_progress_select" on public.lesson_progress;
create policy "lesson_progress_select"
  on public.lesson_progress for select
  to authenticated
  using (
    student_id = auth.uid()
    or public.is_teacher_or_administrator()
  );

-- Write: students manage only their own rows. Teachers cannot fabricate or
-- edit a student's progress from the client.
drop policy if exists "lesson_progress_insert" on public.lesson_progress;
create policy "lesson_progress_insert"
  on public.lesson_progress for insert
  to authenticated
  with check (student_id = auth.uid());

drop policy if exists "lesson_progress_update" on public.lesson_progress;
create policy "lesson_progress_update"
  on public.lesson_progress for update
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

drop policy if exists "lesson_progress_delete" on public.lesson_progress;
create policy "lesson_progress_delete"
  on public.lesson_progress for delete
  to authenticated
  using (student_id = auth.uid() or public.is_administrator());

-- ----------------------------------------------------------------------------
-- announcements: visual classroom announcements. Students see active ones
-- inside their display window; emergency announcements are just a type with
-- stronger visual treatment in the UI, never a sound-only alert.
-- ----------------------------------------------------------------------------

create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(trim(title)) > 0),
  body        text,
  type        public.announcement_type not null default 'info',
  is_active   boolean not null default true,
  starts_at   timestamptz not null default now(),
  expires_at  timestamptz,
  created_by  uuid not null references public.profiles (id) on delete restrict,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (expires_at is null or expires_at > starts_at)
);

create index if not exists announcements_active_window_idx
  on public.announcements (is_active, starts_at desc, expires_at);
create index if not exists announcements_created_by_idx
  on public.announcements (created_by);

drop trigger if exists announcements_set_updated_at on public.announcements;
create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

alter table public.announcements enable row level security;

-- Read: active announcements inside their window for everyone signed in;
-- inactive/expired ones only for their creator and administrators.
drop policy if exists "announcements_select" on public.announcements;
create policy "announcements_select"
  on public.announcements for select
  to authenticated
  using (
    (
      is_active
      and starts_at <= now()
      and (expires_at is null or expires_at > now())
    )
    or created_by = auth.uid()
    or public.is_administrator()
  );

drop policy if exists "announcements_insert" on public.announcements;
create policy "announcements_insert"
  on public.announcements for insert
  to authenticated
  with check (
    public.is_teacher_or_administrator()
    and created_by = auth.uid()
  );

drop policy if exists "announcements_update" on public.announcements;
create policy "announcements_update"
  on public.announcements for update
  to authenticated
  using (created_by = auth.uid() or public.is_administrator())
  with check (created_by = auth.uid() or public.is_administrator());

drop policy if exists "announcements_delete" on public.announcements;
create policy "announcements_delete"
  on public.announcements for delete
  to authenticated
  using (created_by = auth.uid() or public.is_administrator());

-- ----------------------------------------------------------------------------
-- notifications: per-user inbox items (new lesson, announcement, reminder).
-- Teachers/admins may create them for a recipient; in a larger deployment,
-- prefer creating them from server code or a trigger so recipients are
-- computed, not chosen arbitrarily by a client.
-- ----------------------------------------------------------------------------

create table if not exists public.notifications (
  id                      uuid primary key default gen_random_uuid(),
  user_id                 uuid not null references public.profiles (id) on delete cascade,
  title                   text not null check (char_length(trim(title)) > 0),
  body                    text,
  type                    text not null default 'info',
  related_lesson_id       uuid references public.lessons (id) on delete set null,
  related_announcement_id uuid references public.announcements (id) on delete set null,
  is_read                 boolean not null default false,
  read_at                 timestamptz,
  created_at              timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid() or public.is_administrator());

drop policy if exists "notifications_insert" on public.notifications;
create policy "notifications_insert"
  on public.notifications for insert
  to authenticated
  with check (public.is_teacher_or_administrator());

-- Recipients can mark their own notifications read (and delete them). The
-- policy cannot restrict which columns change; if that matters, move the
-- mark-as-read action behind a server route or an RPC.
drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "notifications_delete" on public.notifications;
create policy "notifications_delete"
  on public.notifications for delete
  to authenticated
  using (user_id = auth.uid() or public.is_administrator());

-- ----------------------------------------------------------------------------
-- sign_entries: the sign language library.
--
-- sign_language records WHICH sign language the media shows. Indian Sign
-- Language (ISL) and American Sign Language (ASL) are different languages;
-- never present ASL media as ISL. is_placeholder stays true until real,
-- licensed media is attached, and the UI must label placeholder entries as
-- "media coming soon" instead of showing a generated or guessed gesture.
-- source_name / source_url / license keep attribution with the entry.
-- ----------------------------------------------------------------------------

create table if not exists public.sign_entries (
  id             uuid primary key default gen_random_uuid(),
  term           text not null check (char_length(trim(term)) > 0),
  category       public.sign_category not null,
  sign_language  text not null default 'ISL'
                   check (sign_language in ('ISL', 'ASL', 'BSL', 'other')),
  description    text,
  media_url      text,
  media_type     text check (media_type in ('video', 'image')),
  thumbnail_url  text,
  source_name    text,
  source_url     text,
  license        text,
  is_placeholder boolean not null default true,
  sort_order     integer not null default 0,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (term, category, sign_language),
  check (is_placeholder or media_url is not null)
);

create index if not exists sign_entries_category_sort_idx
  on public.sign_entries (category, sort_order, term);
create index if not exists sign_entries_term_lower_idx
  on public.sign_entries (lower(term));

drop trigger if exists sign_entries_set_updated_at on public.sign_entries;
create trigger sign_entries_set_updated_at
  before update on public.sign_entries
  for each row execute function public.set_updated_at();

alter table public.sign_entries enable row level security;

-- Read: every signed-in user (students, teachers, administrators).
drop policy if exists "sign_entries_select" on public.sign_entries;
create policy "sign_entries_select"
  on public.sign_entries for select
  to authenticated
  using (true);

-- Write: teachers and administrators curate the library.
drop policy if exists "sign_entries_insert" on public.sign_entries;
create policy "sign_entries_insert"
  on public.sign_entries for insert
  to authenticated
  with check (public.is_teacher_or_administrator());

drop policy if exists "sign_entries_update" on public.sign_entries;
create policy "sign_entries_update"
  on public.sign_entries for update
  to authenticated
  using (public.is_teacher_or_administrator())
  with check (public.is_teacher_or_administrator());

drop policy if exists "sign_entries_delete" on public.sign_entries;
create policy "sign_entries_delete"
  on public.sign_entries for delete
  to authenticated
  using (public.is_administrator());

-- Optional starter rows: terms only, no media, clearly placeholders. Uncomment
-- after the first administrator exists, or run them from the SQL Editor (which
-- bypasses RLS). Replace each placeholder with real licensed media before
-- presenting the entry as a sign demonstration.
--
-- insert into public.sign_entries (term, category, sign_language, is_placeholder, sort_order)
-- values
--   ('A', 'alphabet', 'ISL', true, 1),
--   ('B', 'alphabet', 'ISL', true, 2),
--   ('1', 'numbers', 'ISL', true, 1),
--   ('Teacher', 'classroom_words', 'ISL', true, 1),
--   ('Good morning', 'greetings', 'ISL', true, 1),
--   ('Please repeat', 'phrases', 'ISL', true, 1)
-- on conflict (term, category, sign_language) do nothing;

-- ----------------------------------------------------------------------------
-- login_activity: audit trail for the admin panel.
--
-- Rows are written ONLY by server code using the service-role key (see
-- README.md, "Recording login activity"), because:
--   * a failed login has no signed-in user to satisfy an RLS write policy, and
--   * letting clients write their own audit rows would let them forge or
--     erase history.
-- There are therefore deliberately no INSERT/UPDATE/DELETE policies here.
-- user_id is nullable so failed attempts against unknown emails can still be
-- recorded. Never store passwords, tokens or session secrets in this table.
-- ----------------------------------------------------------------------------

create table if not exists public.login_activity (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles (id) on delete set null,
  username       text,
  email          text not null,
  login_at       timestamptz not null default now(),
  logout_at      timestamptz,
  session_status public.session_status not null default 'active',
  failure_reason text,
  ip_address     inet,
  user_agent     text,
  created_at     timestamptz not null default now(),
  check (logout_at is null or logout_at >= login_at)
);

create index if not exists login_activity_login_at_idx
  on public.login_activity (login_at desc);
create index if not exists login_activity_user_idx
  on public.login_activity (user_id, login_at desc);
create index if not exists login_activity_email_lower_idx
  on public.login_activity (lower(email), login_at desc);
create index if not exists login_activity_status_idx
  on public.login_activity (session_status, login_at desc);

alter table public.login_activity enable row level security;

-- Read: administrators see the full history; a user may see their own rows.
-- Students and teachers cannot read anyone else's activity.
drop policy if exists "login_activity_select" on public.login_activity;
create policy "login_activity_select"
  on public.login_activity for select
  to authenticated
  using (public.is_administrator() or user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Sign-up trigger: create a student profile for every new Supabase Auth user.
--
-- Username/full name come from sign-up metadata (options.data in
-- supabase.auth.signUp). Role is intentionally NOT read from metadata.
-- If the requested username is missing or already taken, a unique fallback is
-- generated so account creation never fails because of the profile row; the
-- user can rename themselves later from their profile page.
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text := nullif(trim(new.raw_user_meta_data ->> 'username'), '');
  final_username text;
begin
  if requested_username is not null
     and char_length(requested_username) between 3 and 40
     and not exists (
       select 1 from public.profiles
       where lower(username) = lower(requested_username)
     ) then
    final_username := requested_username;
  else
    final_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;

  insert into public.profiles (id, username, full_name, email, role)
  values (
    new.id,
    final_username,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    new.email,
    'student'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync if the user changes their email in Supabase
-- Auth, so admin search stays accurate.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- ============================================================================
-- End of schema.
--
-- Next steps (see README.md):
--   1. Register the first account through the app (it becomes a student).
--   2. Promote it in the SQL Editor:
--        update public.profiles
--        set role = 'administrator'
--        where lower(email) = lower('you@example.com');
--   3. Create Storage buckets for lesson/sign media and add their policies.
-- ============================================================================
