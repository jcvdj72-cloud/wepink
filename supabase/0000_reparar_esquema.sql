-- ============================================================
-- WePink — Reparar esquema (version vieja -> repo)
-- ------------------------------------------------------------
-- SOLO si la base ya tenia tablas de una version anterior y estan
-- vacias. Este archivo las elimina para poder recrear el esquema
-- correcto con aplicar_todo.sql.
--
-- Orden de uso:
--   1) Ejecuta este archivo (0000_reparar_esquema.sql).
--   2) Ejecuta supabase/aplicar_todo.sql completo.
--   3) Ejecuta supabase/crear_admin.sql (edita tu correo).
-- ============================================================

drop view if exists public.public_raffle_board cascade;

drop table if exists public.payment_proofs cascade;
drop table if exists public.reservation_items cascade;
drop table if exists public.raffle_numbers cascade;
drop table if exists public.reservations cascade;
drop table if exists public.publication_posts cascade;
drop table if exists public.raffles cascade;
drop table if exists public.products cascade;
drop table if exists public.categories cascade;
drop table if exists public.admin_users cascade;
drop table if exists public.store_settings cascade;

drop function if exists public.is_admin() cascade;
drop function if exists public.is_admin_or_service() cascade;