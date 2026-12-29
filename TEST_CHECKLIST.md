# SIGNOVA – Manual Test Checklist

Use this checklist for the standalone Next.js + Supabase app (and, where the
feature exists, for the Muse Space version). Test with three separate
accounts — one student, one teacher, one administrator — ideally in separate
browser profiles or private windows so sessions do not mix.

Before starting:

- [ ] Supabase project created and `supabase/schema.sql` run without errors.
- [ ] `.env.local` filled from `.env.example`; dev server restarted.
- [ ] First administrator provisioned using the SQL step in `README.md`.
- [ ] Note the current time in IST (Asia/Kolkata) for timestamp checks.

Record pass/fail and the exact error message for anything that fails. Never
paste real passwords or API keys into test notes or screenshots.

## 1. Registration

- [ ] Register a new student with a fresh email, username and password.
- [ ] If email confirmation is enabled: confirmation email arrives, the link
      returns to the app, and the account can then sign in.
- [ ] The new account lands on the **student** dashboard (not teacher/admin).
- [ ] In Supabase Table Editor, a matching `profiles` row exists with
      `role = 'student'` and the chosen username.
- [ ] Registering again with the same email is rejected with a clear message.
- [ ] Registering with an already-taken username is rejected or handled
      clearly (the account must not end up with a duplicate username).
- [ ] Weak/short password is rejected according to the Auth settings.
- [ ] Tamper check (optional, for the developer): a sign-up request modified
      to include `role: 'administrator'` in user metadata still creates a
      **student** profile.

## 2. Login and logout

- [ ] Student logs in with correct credentials and reaches the student
      dashboard.
- [ ] Refreshing the page keeps the session (persistent login).
- [ ] Opening a protected URL (for example the student dashboard) while
      logged out redirects to the login page.
- [ ] Logout returns to the landing/login page, and protected URLs redirect
      to login again afterwards.
- [ ] "Forgot password" sends a reset email; the link opens the reset page;
      the new password works and the old one no longer does.
- [ ] Teacher and administrator accounts each land on their own dashboard
      after login.

## 3. Login history and failed attempts (admin)

- [ ] After a successful student login, `login_activity` has a new row with
      the student's username, user ID, email, login time and
      `session_status = 'active'`.
- [ ] After that student logs out, the same row shows a logout time and
      `session_status = 'logged_out'`.
- [ ] Attempt to log in with a correct email but wrong password: login is
      refused with a generic error (it must not confirm whether the email
      exists), and a `failed` row is recorded with the attempted email and
      time.
- [ ] Attempt to log in with an email that is not registered: same generic
      error, and a `failed` row is recorded with no user ID.
- [ ] The admin panel shows the history with search by email/username.
- [ ] Admin filters work: by session status (active / logged out / failed)
      and by date range; results match the table contents.
- [ ] A student cannot see login history (no menu entry, and directly
      visiting the admin URL is blocked). A teacher also cannot see other
      users' login history.
- [ ] No password, token or session secret appears anywhere in the
      `login_activity` table or the admin UI.

## 4. Role-based access

- [ ] Student: can view published lessons, sign library, announcements and
      own progress; cannot open teacher or admin pages (direct URL entry
      included).
- [ ] Student cannot create/edit/delete lessons or announcements, even by
      calling the API directly with their session (RLS should reject it).
- [ ] Student cannot see another student's progress or notifications.
- [ ] Teacher: can create lessons and announcements; cannot open the admin
      panel or change anyone's role.
- [ ] Teacher cannot edit or delete another teacher's lesson (unless your
      deployment deliberately allows it — if so, note the decision).
- [ ] Administrator: can view users, change roles, and read login history.
- [ ] Role change takes effect: promote the student test account to teacher,
      have them sign out/in, and confirm they now reach the teacher
      dashboard. Demote them back and confirm access is removed.
- [ ] A non-admin cannot change their own role through the profile page or a
      direct API call.

## 5. Lessons (teacher creates, student learns)

- [ ] Teacher creates a lesson with title, description, subject and content;
      saves it as **draft**.
- [ ] Draft lesson is visible to the creating teacher but **not** to the
      student account.
- [ ] Teacher uploads/links an image and a video, adds a subtitle (`.vtt`)
      file, and publishes the lesson.
- [ ] Student sees the published lesson, opens it, and the video plays with
      captions visible and toggleable.
- [ ] Student progress updates: opening/completing the lesson changes
      `lesson_progress` (status, percent, last accessed), the student
      dashboard progress reflects it, and the lesson appears under recently
      accessed.
- [ ] Teacher can see student progress for the lesson/class.
- [ ] Editing the lesson (title/content) shows the updated version to the
      student; archiving/unpublishing removes it from the student view.
- [ ] A lesson without a video still displays cleanly (image/text only), and
      a missing subtitle file is shown honestly (no fake "captions on").

## 6. Live speech-to-text

Supported browser (test in Chrome or Edge on the classroom device):

- [ ] Opening the transcription page shows a clear microphone status
      (idle) and Start/Stop controls.
- [ ] Pressing Start requests microphone permission; denying it shows a
      plain-language visual message and offers manual text input.
- [ ] Allowing it and speaking shows words appearing in large readable text,
      updating continuously (interim words distinguished from final text if
      implemented).
- [ ] Stop halts transcription and updates the status indicator; Start works
      again afterwards.
- [ ] Clear empties the transcript area.
- [ ] Recognition language is set as expected (for example `en-IN`); note
      accuracy with normal classroom distance and background noise.
- [ ] The page explains that recognition may use the browser vendor's cloud
      service (privacy notice) before first use.

Unsupported/limited browser (for example Firefox on Android, or any browser
without `SpeechRecognition`):

- [ ] The page states honestly that speech recognition is not available in
      this browser — it must not show a fake listening state or invented
      transcript.
- [ ] Manual text input fallback is offered, and typed text appears in the
      same large transcript display.
- [ ] Manual mode also works in a supported browser (teacher chooses to type
      instead of speak).

## 7. Sign language library

- [ ] Library shows categories: alphabet, numbers, classroom words,
      greetings, phrases.
- [ ] Category filter shows only entries from that category.
- [ ] Search finds an entry by term (try partial and different-case input);
      a search with no matches shows a clear empty state.
- [ ] Every entry displays which sign language it is (ISL/ASL/BSL/other).
- [ ] Entries with real media play the video/show the image, with source and
      licence attribution visible.
- [ ] Placeholder entries are clearly labelled as placeholder/"media coming
      soon" and show no generated or guessed gesture.
- [ ] Teacher/admin can add or edit an entry; a student cannot.

## 8. Visual announcements and notifications

- [ ] Teacher creates an announcement (for example "Class starting") with a
      type and display window; it appears visually for the student account.
- [ ] Emergency-type announcement is visually distinct (colour/icon/text)
      and does not rely on sound.
- [ ] An expired or deactivated announcement no longer shows to students but
      is still visible to its creator/admin.
- [ ] A future-scheduled announcement does not show before its start time.
- [ ] Student receives a notification for relevant events (new lesson /
      announcement, if implemented), can open it, and marking it read updates
      the unread count/state.
- [ ] Students cannot create announcements or see other users' notifications.

## 9. Admin panel

- [ ] Admin sees the registered users list with username, email and role.
- [ ] User search finds accounts by username and by email.
- [ ] Role filter (student/teacher/administrator) returns only matching users.
- [ ] Changing a user's role saves, is reflected in `profiles`, and takes
      effect on that user's next sign-in (see section 4).
- [ ] Recent activity view matches the latest `login_activity` rows.
- [ ] Admin actions are unavailable to teacher/student accounts, including
      via direct URL or API calls.

## 10. IST timestamps

- [ ] Perform a login at a known IST time; the admin history shows that same
      IST time (not UTC, not the server's timezone).
- [ ] Logout time, announcement start/expiry display and "recently accessed"
      times are also shown in IST.
- [ ] Repeat with the device timezone temporarily set to something else
      (for example UTC): displayed times should still be IST.
- [ ] In the database, stored values remain `timestamptz` (UTC) — conversion
      happens only for display.

## 11. Mobile responsiveness

Test at a small phone width (about 360–390 px) and a tablet width:

- [ ] Landing page hero, tagline and CTA buttons (Explore Learning, Get
      Started, Sign In) are readable and tappable; no horizontal scrolling.
- [ ] Login/registration forms are usable; inputs do not zoom awkwardly or
      get cut off.
- [ ] Student/teacher/admin dashboards: sidebar collapses to a usable mobile
      navigation; cards stack; tables scroll or reflow without hiding key
      actions.
- [ ] Speech-to-text transcript text stays large and readable on mobile.
- [ ] Sign library cards, search and filters work with touch.
- [ ] Announcements are fully visible without sideways scrolling.

## 12. Accessibility: keyboard, motion, visual clarity

- [ ] Full keyboard walkthrough: Tab reaches every interactive element in a
      logical order, focus is clearly visible, Enter/Space activates
      controls, Esc closes modals/menus, and there are no keyboard traps.
- [ ] Skip-to-content or equivalent landmark navigation works if provided.
- [ ] With `prefers-reduced-motion` enabled (OS setting or browser
      emulation), animations are reduced/disabled and all content is still
      reachable and readable.
- [ ] Text contrast is readable on the deep navy background, including
      muted/secondary text and text over gradients/glass cards.
- [ ] Every video has captions or a clearly labelled reason it does not;
      images have meaningful alt text; icon-only buttons have accessible
      labels.
- [ ] No information is conveyed by sound alone, and no status is conveyed
      by colour alone (pair colour with text/icon, for example microphone
      status and announcement type).
- [ ] Form errors are announced in text next to the field, not only by a
      red border.
- [ ] Zoom to 200%: layout remains usable without clipped text or overlapping
      controls.

## Sign-off

- [ ] All sections above pass, or failures are logged with steps to
      reproduce.
- [ ] Test accounts are removed or demoted before real students are invited.
- [ ] Production Auth URLs, email confirmation and backups are configured as
      described in `README.md`.
