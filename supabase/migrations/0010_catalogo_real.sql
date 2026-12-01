-- ============================================================
-- WePink — Reemplazar catálogo (6 prueba -> 7 reales)
-- Precios/stock de referencia temporales. Idempotente.
-- Ejecutar en el SQL Editor de Supabase.
-- Nota: 'on_order' se normaliza a 'made_to_order'.
-- ============================================================

-- 1) Ocultar los 6 productos de prueba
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

-- 2) Categorías nuevas (si no existen)
insert into public.categories (name, slug, description, sort_order) values
  ('Herramientas de calor', 'herramientas-de-calor', 'Cepillos, planchas y rizadores.', 4),
  ('Protección térmica', 'proteccion-termica', 'Protectores para el cabello.', 5)
on conflict (slug) do nothing;

-- 3) Insertar los 7 productos
insert into public.products
  (category_id, name, slug, description, price, stock, availability, images, is_active, is_featured, sort_order)
select
  c.id, v.name, v.slug, v.description, v.price, v.stock,
  v.availability::public.product_availability, '{}'::text[], true, false, v.sort_order
from (values
  ('tymo-hair-straightener', 'TYMO Hair Straightener (Cepillo alisador térmico)', 'Cepillo alisador térmico.', 220, 3, 'available', 'herramientas-de-calor', 1),
  ('enzo-professional-multiestilizador', 'ENZO Professional Multiestilizador 5 en 1', 'Multiestilizador 5 en 1.', 240, 2, 'available', 'herramientas-de-calor', 2),
  ('tymo-curlpro', 'TYMO CurlPro (Rizador automático)', 'Rizador automático.', 210, 2, 'made_to_order', 'herramientas-de-calor', 3),
  ('tymo-rovy', 'TYMO Rovy (Plancha de ondas)', 'Plancha de ondas.', 190, 2, 'made_to_order', 'herramientas-de-calor', 4),
  ('tymo-wave-pro', 'TYMO Wave Pro (Cepillo alisador profesional)', 'Cepillo alisador profesional.', 230, 2, 'available', 'herramientas-de-calor', 5),
  ('protector-termico-keratina', 'Protector Térmico Capilar con Keratina', 'Protector térmico con keratina.', 85, 4, 'available', 'proteccion-termica', 6),
  ('protector-termico-cirugia-capilar', 'Protector Térmico Capilar con Cirugía Capilar (Botox)', 'Protector térmico con cirugía capilar (botox).', 90, 4, 'available', 'proteccion-termica', 7)
) as v(slug, name, description, price, stock, availability, category_slug, sort_order)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;