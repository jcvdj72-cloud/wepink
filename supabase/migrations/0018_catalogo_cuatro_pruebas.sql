-- ============================================================
-- WePink — Catálogo con exactamente 4 productos de prueba
-- Deja el catálogo con 4 productos activos de prueba, bien
-- presentados. Solo cambia DATOS: no altera tablas, columnas,
-- tipos, RLS ni funciones. No borra nada: el catálogo anterior
-- se OCULTA (is_active = false) y no se tocan rifas ni
-- publicaciones. Idempotente: se puede ejecutar varias veces
-- sin duplicar datos. Ejecutar en el SQL Editor de Supabase.
-- ============================================================

begin;

-- 1) Ocultar todo el catálogo vigente (sin borrarlo)
update public.products
set is_active = false, is_featured = false, updated_at = now()
where is_active = true;

update public.categories
set is_active = false, updated_at = now()
where is_active = true;

-- 2) Categorías de prueba (upsert por slug, activándolas)
insert into public.categories (name, slug, description, sort_order, is_active)
values
  ('Cuidado personal', 'cuidado-personal', 'Cuidados diarios para tu piel y tu cuerpo.', 1, true),
  ('Perfumería', 'perfumeria', 'Aromas y fragancias para cada momento.', 2, true)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    is_active = true,
    sort_order = excluded.sort_order,
    updated_at = now();

-- 3) Exactamente 4 productos de prueba (upsert por slug)
insert into public.products
  (category_id, name, slug, description, price, stock, availability,
   images, is_active, is_featured, sort_order)
select
  c.id, v.name, v.slug, v.description, v.price, v.stock,
  'available'::public.product_availability, '{}'::text[], true, v.is_featured, v.sort_order
from (values
  ('Prueba 1 · Crema de hidratación diaria', 'prueba-1-crema-hidratacion-diaria', 'Hidratación diaria para tu piel y tu cuerpo, con una textura suave que se absorbe rápido.', 45.00, 12, true, 'cuidado-personal', 1),
  ('Prueba 2 · Bruma de aroma suave', 'prueba-2-bruma-aroma-suave', 'Aroma suave y fresco para acompañarte durante el día, con un toque delicado y elegante.', 55.00, 10, true, 'perfumeria', 2),
  ('Prueba 3 · Sérum de textura ligera', 'prueba-3-serum-textura-ligera', 'Textura ligera y acabado sedoso para tu piel, ideal para sumar a tu rutina diaria.', 70.00, 8, false, 'cuidado-personal', 3),
  ('Prueba 4 · Set de prueba para tu rutina', 'prueba-4-set-prueba-rutina', 'Formato práctico en set de prueba para armar tu rutina diaria sin complicaciones.', 90.00, 6, true, 'perfumeria', 4)
) as v(name, slug, description, price, stock, is_featured, category_slug, sort_order)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do update
set category_id = excluded.category_id,
    name = excluded.name,
    description = excluded.description,
    price = excluded.price,
    stock = excluded.stock,
    availability = excluded.availability,
    images = excluded.images,
    is_active = excluded.is_active,
    is_featured = excluded.is_featured,
    sort_order = excluded.sort_order,
    updated_at = now();

commit;

notify pgrst, 'reload schema';