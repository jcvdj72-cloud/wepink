-- ============================================================
-- WePink — Fase 1 · Storage
-- Público: catálogo, logo y QR. Privado: comprobantes.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('catalogo', 'catalogo', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('comprobantes', 'comprobantes', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Lectura pública del catálogo (fotos, logo y QR)
drop policy if exists "catalogo lectura publica" on storage.objects;
create policy "catalogo lectura publica" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'catalogo');

-- Solo la administradora sube o cambia archivos del catálogo
drop policy if exists "catalogo escritura admin" on storage.objects;
create policy "catalogo escritura admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'catalogo' and public.is_admin());

drop policy if exists "catalogo cambio admin" on storage.objects;
create policy "catalogo cambio admin" on storage.objects
  for update to authenticated
  using (bucket_id = 'catalogo' and public.is_admin())
  with check (bucket_id = 'catalogo' and public.is_admin());

drop policy if exists "catalogo borrado admin" on storage.objects;
create policy "catalogo borrado admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'catalogo' and public.is_admin());

-- Comprobantes: nadie público. La subida va por el servidor (service_role)
-- y la lectura se hace con URL firmada desde el panel.
drop policy if exists "comprobantes lectura admin" on storage.objects;
create policy "comprobantes lectura admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'comprobantes' and public.is_admin());
