-- ============================================================
-- WePink — Permisos de lectura publica
-- RLS ya filtra; aqui solo damos el GRANT que faltaba.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant select on public.store_settings to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.raffles to anon, authenticated;

-- La cartilla publica ya tenia su GRANT en 0001; se reafirma.
grant select on public.public_raffle_board to anon, authenticated;

-- Las funciones de seguridad ya tienen EXECUTE en 0001; se reafirma.
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_admin_or_service() to anon, authenticated, service_role;