-- ============================================================================
-- SIGNOVA storage policies for the PRIVATE buckets: lesson-media, sign-media
--
-- Run once in Supabase Dashboard -> SQL Editor, AFTER creating both buckets
-- as Private (Storage -> New bucket -> Public bucket OFF) and after
-- supabase/schema.sql (this file uses public.is_teacher_or_administrator()).
-- Safe to re-run: policies are dropped and recreated.
--
-- Rules:
--   * Any signed-in user can READ files (the app serves them via signed URLs,
--     so links expire and anonymous visitors get nothing).
--   * Only teachers and administrators can UPLOAD, REPLACE or DELETE files.
--   * Students can never write to storage.
-- ============================================================================

drop policy if exists "signova_storage_select" on storage.objects;
create policy "signova_storage_select"
  on storage.objects for select
  to authenticated
  using (bucket_id in ('lesson-media', 'sign-media'));

drop policy if exists "signova_storage_insert" on storage.objects;
create policy "signova_storage_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('lesson-media', 'sign-media')
    and public.is_teacher_or_administrator()
  );

drop policy if exists "signova_storage_update" on storage.objects;
create policy "signova_storage_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('lesson-media', 'sign-media')
    and public.is_teacher_or_administrator()
  )
  with check (
    bucket_id in ('lesson-media', 'sign-media')
    and public.is_teacher_or_administrator()
  );

drop policy if exists "signova_storage_delete" on storage.objects;
create policy "signova_storage_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('lesson-media', 'sign-media')
    and public.is_teacher_or_administrator()
  );
