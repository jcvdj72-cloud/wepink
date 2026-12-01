-- ============================================================
-- WePink — Limpiar productos de prueba
-- Oculta los 6 productos de ejemplo (reversible: is_active=true).
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

update public.products
set is_active = false, updated_at = now()
where slug in (
  'shampoo-solido-romero',
  'mascarilla-capilar-keratina',
  'aceite-capilar-argan',
  'labial-mate-rosa',
  'serum-facial-vitamina-c',
  'set-cuidado-viaje'
);

-- Opcional: eliminar solo los que no tengan reservas asociadas.
-- delete from public.products p
-- where p.slug in (
--   'shampoo-solido-romero','mascarilla-capilar-keratina','aceite-capilar-argan',
--   'labial-mate-rosa','serum-facial-vitamina-c','set-cuidado-viaje'
-- )
-- and not exists (select 1 from public.reservation_items ri where ri.product_id = p.id);