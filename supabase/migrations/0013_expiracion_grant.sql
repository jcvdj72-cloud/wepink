-- ============================================================
-- WePink — Permitir ejecutar la expiración de reservas
-- La función expire_reservations() ya existe (0002) y es SECURITY DEFINER;
-- se invoca desde el panel (lógica de servidor, sin triggers).
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant execute on function public.expire_reservations() to authenticated;