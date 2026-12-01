-- ============================================================
-- WePink — Permisos de lectura para el panel (admin)
-- RLS ya filtra por is_admin(); aquí solo damos el GRANT que faltaba.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant select on public.reservations      to authenticated;
grant select on public.reservation_items to authenticated;
grant select on public.payment_proofs    to authenticated;
grant select on public.raffle_numbers    to authenticated;
grant select on public.admin_users       to authenticated;

-- Reafirmar EXECUTE de las acciones de reserva (ya en 0002).
grant execute on function public.confirm_payment(uuid) to authenticated;
grant execute on function public.mark_delivered(uuid) to authenticated;
grant execute on function public.cancel_reservation(uuid, text) to authenticated;