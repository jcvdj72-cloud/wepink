-- ============================================================
-- WePink — Storage: bucket de videos de la portada
-- Solo Storage. No altera tablas, columnas, tipos ni lógica de negocio.
-- El bucket `videos` es público y se crea desde el panel; aquí se
-- garantiza su existencia y las políticas RLS que faltaban.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', true, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Lectura pública de los videos de la portada
drop policy if exists "videos lectura publica" on storage.objects;
create policy "videos lectura publica" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'videos');

-- Solo la administradora sube videos
drop policy if exists "videos escritura admin" on storage.objects;
create policy "videos escritura admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'videos' and public.is_admin());

-- Solo la administradora cambia videos
drop policy if exists "videos cambio admin" on storage.objects;
create policy "videos cambio admin" on storage.objects
  for update to authenticated
  using (bucket_id = 'videos' and public.is_admin())
  with check (bucket_id = 'videos' and public.is_admin());

-- Solo la administradora borra videos
drop policy if exists "videos borrado admin" on storage.objects;
create policy "videos borrado admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'videos' and public.is_admin());

notify pgrst, 'reload schema';