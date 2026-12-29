# SIGNOVA — Smart Inclusive Classroom

**Learn Without Barriers.** Education Without Communication Barriers.

An SDG 4 (Quality Education) web app for students with hearing disabilities:
sign language library, real-time subtitles (live captions), visual lessons
with captioned video and flashcards, visual announcements, and
Student / Teacher / Administrator roles with IST login history.

Stack: Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion +
Supabase (Auth, PostgreSQL with RLS, private Storage buckets).

> Honest status: this codebase is complete and builds cleanly, but it only
> becomes a working multi-user app once **your** Supabase keys are in
> `.env.local`. Without keys it shows a setup notice instead of pretending
> to work. Sign media ships as labelled placeholders — real, licensed ISL
> videos must be added by you (never generated gestures).

## Run it locally

Prerequisites: Node.js 20+ and a Supabase project with the schema applied.

```bash
cd signova-nextjs
npm install
cp .env.example .env.local   # then fill in your values (see below)
npm run dev                  # http://localhost:3000
```

Production build check: `npm run build`, then `npm start`.

## Environment variables (`.env.local`)

Get these from Supabase Dashboard → **Project Settings → API Keys**
(and the project URL from the **Connect** button / Data API page):

| Variable | Value | Safety |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_…`) or legacy anon key | Public by design; RLS protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_…`) or legacy service_role key | **SERVER ONLY.** Bypasses RLS. Never prefix with `NEXT_PUBLIC_`, never paste into chat/screenshots, never commit |
| `NEXT_PUBLIC_SITE_URL` | Optional, e.g. `http://localhost:3000` locally | Public |

`.env.local` is git-ignored. Restart `npm run dev` after changing it.
If the secret key is ever exposed, rotate it in the dashboard immediately.

## Supabase setup checklist

Already done for the `signova` project (29 Dec 2026): project created,
`supabase/schema.sql` run, Confirm email OFF (development), Site URL
`http://localhost:3000`, redirect `http://localhost:3000/**`, private
buckets `lesson-media` and `sign-media` created. Still to run once:

1. **Storage policies** — paste `supabase/storage-policies.sql` into the
   SQL Editor and run it. Without this, teacher uploads will be rejected
   and signed playback URLs will fail. (Signed-in users read; only
   teachers/administrators upload.)
2. **Sign seed (optional but recommended)** — run
   `supabase/seed-signs.sql` to load 85 placeholder ISL terms
   (alphabet, numbers, classroom words, greetings, phrases).
3. **Keys into `.env.local`** as above.

For a fresh project instead: run `supabase/schema.sql`, configure Auth
(Email provider on; Site URL + redirect URLs), create the two private
buckets, then steps 1–3.

## First administrator (safe provisioning)

There is deliberately no public admin sign-up; everyone registers as a
student and the database ignores any role sent by the client.

1. Register through the app (`/register`) with the email that will own
   the system.
2. In Supabase Dashboard → SQL Editor, run:

   ```sql
   update public.profiles
   set role = 'administrator'
   where lower(email) = lower('you@example.com');
   ```

3. Sign out and back in — you land on `/admin`.
4. Promote teachers from **Admin → Users & roles**. Role changes take
   effect on the user's next sign-in.

## How features map to the schema

- **Auth**: Supabase email/password; sessions via `@supabase/ssr`
  middleware; protected routes redirect to `/login`; `/dashboard`
  redirects by role. Forgot password uses Supabase reset email →
  `/auth/callback` → `/reset-password`.
- **Login history**: `POST /api/auth/login-activity` (server-only,
  service-role key, basic rate limit) records login, logout and failed
  attempts into `login_activity`. Passwords/tokens are never stored.
  Admin views format timestamps in IST (`Asia/Kolkata`).
- **Lessons**: teachers create/edit with status draft/published/archived,
  upload video/image/.vtt captions to the private `lesson-media` bucket
  (stored as paths, played via signed URLs) or paste links. Students see
  published lessons only (RLS), progress is saved in `lesson_progress`,
  and publishing notifies students.
- **Flashcards**: the schema has no flashcards column, so teachers add
  lines like `Flashcard: Question | Answer` in lesson notes; the lesson
  page renders them as interactive cards.
- **Sign library**: search + category filters over `sign_entries`.
  `is_placeholder` entries show "Sign video coming soon". Real media
  needs `media_url`, `source_name`, `source_url`, `license` and
  `is_placeholder = false`. Official source: ISLRTC ISL Dictionary
  (check reuse terms; ISL is not ASL).
- **Live captions**: real `SpeechRecognition`/`webkitSpeechRecognition`
  (en-IN, ta-IN, hi-IN), interim + final text, mic status, start/stop/
  clear, manual typing fallback, honest unsupported-browser message.
  Needs HTTPS or localhost and microphone permission; test in Chrome/
  Edge on the actual classroom device. Recognition may use the browser
  vendor's cloud service — tell the class first.
- **Announcements/notifications**: teachers post visual announcements
  (info, class starting, break time, assignment, emergency) with a
  display window; students get visual notifications.

## What still needs you

- Your three keys in `.env.local` (above), then a real end-to-end test
  with student/teacher/admin accounts — see `TEST_CHECKLIST.md`.
- Run `supabase/storage-policies.sql` (and optionally
  `supabase/seed-signs.sql`) in the SQL Editor.
- Register first and promote yourself to administrator (SQL above)
  before inviting anyone.
- Real licensed ISL sign media, or launch with labelled placeholders.
- Microphone/speech test on your phone/laptop (Chrome recommended).
- Before real student data: turn **Confirm email ON** (with a proper
  SMTP sender if needed), update Auth Site/Redirect URLs to your
  production domain, and review whether login IP/user-agent collection
  fits your institution's privacy expectations.
- Deployment (e.g. Vercel) with the same env vars set in the host
  dashboard; secret key as a server-only variable.

## Project structure

```text
src/app/            routes (landing, auth, student, teacher, admin,
                    signs, live-captions, announcements, notifications,
                    profile, api/auth/login-activity, auth/callback)
src/components/     UI, forms, live captions, sign library, flashcards
src/lib/            env check, types, IST formatting, Supabase clients
src/middleware.ts   session refresh + protected-route redirects
supabase/           schema.sql, storage-policies.sql, seed-signs.sql
```
