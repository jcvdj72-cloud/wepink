-- ============================================================
-- WePink — Permisos de escritura para el panel (admin)
-- RLS ya filtra por is_admin(); aquí damos los GRANT que faltaban.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant insert, update, delete on public.products          to authenticated;
grant insert, update, delete on public.categories        to authenticated;
grant insert, update, delete on public.raffles           to authenticated;
grant insert, update, delete on public.raffle_numbers    to authenticated;
grant insert, update, delete on public.store_settings    to authenticated;
grant insert, update, delete on public.publication_posts to authenticated;