-- ============================================================
-- WePink — Catálogo genérico neutro
-- Reemplaza el catálogo/inventario de ejemplo por un catálogo
-- neutro de boutique de belleza y bienestar + perfumería y aromas.
-- Solo cambia DATOS: no altera tablas, columnas, tipos, RLS ni funciones.
-- No borra productos/categorías/rifas (evita romper reservas históricas):
-- el catálogo anterior se OCULTA (is_active = false).
-- Idempotente: se puede ejecutar varias veces sin duplicar datos.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

begin;

-- 1) Ajustes de la tienda
update public.store_settings
set tagline = 'Belleza, cuidado y bienestar con amor',
    payment_instructions = 'Escanea el QR, paga el total y envíanos la foto de tu comprobante. Tu reserva queda guardada por 2 horas.',
    updated_at = now()
where id = 1;

-- 2) Ocultar el catálogo anterior (sin borrarlo)
update public.products
set is_active = false, is_featured = false, updated_at = now()
where is_active = true;

update public.categories
set is_active = false, updated_at = now()
where is_active = true;

-- 3) Categorías neutras (upsert por slug, activándolas)
insert into public.categories (name, slug, description, sort_order, is_active)
values
  ('Cuidado personal', 'cuidado-personal', 'Cuidados diarios para tu piel y tu cuerpo.', 1, true),
  ('Perfumería', 'perfumeria', 'Aromas y fragancias para cada momento.', 2, true),
  ('Bienestar', 'bienestar', 'Pequeños rituales para sentirte bien.', 3, true)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    is_active = true,
    sort_order = excluded.sort_order,
    updated_at = now();

-- 4) Productos neutros de ejemplo (upsert por slug)
insert into public.products
  (category_id, name, slug, description, price, stock, availability,
   images, is_active, is_featured, sort_order)
select
  c.id, v.name, v.slug, v.description, v.price, v.stock,
  v.availability::public.product_availability, '{}'::text[], true, v.is_featured, v.sort_order
from (values
  ('Crema hidratante diaria', 'crema-hidratante-diaria', 'Cuidado diario para tu piel y tu cuerpo.', 65.00, 10, 'available', true, 'cuidado-personal', 1),
  ('Sérum facial de vitamina C', 'serum-facial-vitamina-c', 'Ilumina y cuida tu piel por las mañanas.', 90.00, 6, 'available', true, 'cuidado-personal', 2),
  ('Aceite corporal de almendras', 'aceite-corporal-almendras', 'Nutrición suave para tu piel. Se prepara a pedido.', 55.00, 0, 'made_to_order', false, 'cuidado-personal', 3),
  ('Perfume de vainilla 50 ml', 'perfume-vainilla-50-ml', 'Aroma cálido y dulce para cada día.', 120.00, 5, 'available', true, 'perfumeria', 4),
  ('Perfume de jazmín 50 ml', 'perfume-jazmin-50-ml', 'Fragancia floral suave y elegante.', 120.00, 4, 'available', false, 'perfumeria', 5),
  ('Bruma corporal de rosas', 'bruma-corporal-rosas', 'Un toque fresco de rosas para tu cuerpo.', 48.00, 8, 'available', false, 'perfumeria', 6),
  ('Set de aromas para el hogar', 'set-aromas-hogar', 'Pequeños rituales de aroma para tu casa. Se arma a pedido.', 95.00, 0, 'made_to_order', true, 'bienestar', 7),
  ('Sales de baño relajantes', 'sales-bano-relajantes', 'Un baño tranquilo para relajarte al final del día.', 40.00, 12, 'available', false, 'bienestar', 8)
) as v(name, slug, description, price, stock, availability, is_featured, category_slug, sort_order)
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

-- 5) Rifas: cancelar la rifa de ejemplo anterior si sigue activa
update public.raffles
set status = 'cancelled', updated_at = now()
where title = 'Rifa de lanzamiento WePink'
  and status = 'active';

-- 5b) Insertar una rifa neutra nueva (upsert por título)
insert into public.raffles
  (title, description, price_per_number, total_numbers, draw_at, status, show_buyer_names)
select
  'Rifa de belleza y bienestar',
  'Participa por un set de belleza y bienestar. El sorteo se hace en vivo.',
  10.00,
  100,
  now() + interval '30 days',
  'active',
  false
where not exists (
  select 1 from public.raffles where title = 'Rifa de belleza y bienestar'
);

-- 5c) Generar los 100 números de la rifa neutra
insert into public.raffle_numbers (raffle_id, number)
select rf.id, n
from public.raffles rf
cross join generate_series(1, rf.total_numbers) as n
where rf.title = 'Rifa de belleza y bienestar'
on conflict (raffle_id, number) do nothing;

-- 6) Publicaciones: borrar la de ejemplo e insertar una neutra
delete from public.publication_posts
where title = 'Nuestros favoritos de la semana';

insert into public.publication_posts (type, title, subtitle, payload)
select 'catalog', 'Nuestros favoritos de la semana', 'Belleza, cuidado y bienestar', '{}'::jsonb
where not exists (
  select 1 from public.publication_posts where title = 'Nuestros favoritos de la semana'
);

commit;

notify pgrst, 'reload schema';