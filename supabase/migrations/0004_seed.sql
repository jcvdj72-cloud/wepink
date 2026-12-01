-- ============================================================
-- WePink — Fase 1 · Datos de ejemplo
-- Puedes editar precios, textos y WhatsApp desde el panel.
-- ============================================================

insert into public.store_settings (
  id, store_name, tagline, whatsapp, instagram,
  payment_instructions, currency, timezone, reservation_ttl_minutes, theme_config
) values (
  1,
  'WePink',
  'Cuidado capilar y belleza con amor',
  '59173960932',
  'wepink',
  'Escanea el QR, paga el total y envíanos la foto de tu comprobante. Tu reserva queda guardada por 2 horas.',
  'Bs.',
  'America/La_Paz',
  120,
  '{
    "background": "#FFF8FA",
    "surface": "#FFFFFF",
    "primary": "#D4AF37",
    "primarySoft": "#F3E3B3",
    "rose": "#F7D6E0",
    "text": "#3B2B33",
    "muted": "#8A737D",
    "border": "#F0DDE4"
  }'::jsonb
)
on conflict (id) do nothing;

insert into public.categories (name, slug, description, sort_order)
values
  ('Cuidado capilar', 'cuidado-capilar', 'Shampoos, mascarillas y aceites para tu cabello.', 1),
  ('Maquillaje', 'maquillaje', 'Labiales y básicos para todos los días.', 2),
  ('Rostro y cuerpo', 'rostro-y-cuerpo', 'Sérums y cuidados suaves para tu piel.', 3)
on conflict (slug) do nothing;

insert into public.products (
  category_id, name, slug, description, price, stock, availability,
  images, is_active, is_featured, sort_order
)
select c.id, v.name, v.slug, v.description, v.price, v.stock,
       v.availability::public.product_availability, '{}'::text[], true, v.featured, v.sort_order
from (
  values
    ('cuidado-capilar', 'Shampoo sólido de romero', 'shampoo-solido-romero',
     'Limpia suave y deja el cabello con movimiento. Ideal para uso diario.', 45.00, 8, 'available', true, 1),
    ('cuidado-capilar', 'Mascarilla capilar de keratina', 'mascarilla-capilar-keratina',
     'Nutrición profunda para cabellos secos o con tintura.', 65.00, 5, 'available', true, 2),
    ('cuidado-capilar', 'Aceite capilar de argán', 'aceite-capilar-argan',
     'Unas gotas para brillo y puntas sanas. Se prepara a pedido.', 55.00, 0, 'made_to_order', false, 3),
    ('maquillaje', 'Labial mate rosa', 'labial-mate-rosa',
     'Color rosado suave, larga duración y acabado aterciopelado.', 35.00, 12, 'available', true, 4),
    ('rostro-y-cuerpo', 'Sérum facial de vitamina C', 'serum-facial-vitamina-c',
     'Ilumina y cuida tu piel por las mañanas.', 70.00, 3, 'available', true, 5),
    ('cuidado-capilar', 'Set de viaje para el cabello', 'set-cuidado-viaje',
     'Shampoo, acondicionador y aceite en tamaño pequeño. Se arma a pedido.', 120.00, 0, 'made_to_order', false, 6)
) as v(category_slug, name, slug, description, price, stock, availability, featured, sort_order)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

insert into public.raffles (
  title, description, price_per_number, total_numbers, draw_at, status, show_buyer_names
)
select
  'Rifa de lanzamiento WePink',
  'Participa por un set completo de cuidado capilar. El sorteo se hace en vivo.',
  10.00,
  100,
  now() + interval '30 days',
  'active',
  false
where not exists (
  select 1 from public.raffles where title = 'Rifa de lanzamiento WePink'
);

insert into public.raffle_numbers (raffle_id, number)
select rf.id, n
from public.raffles rf
cross join generate_series(1, rf.total_numbers) as n
where rf.title = 'Rifa de lanzamiento WePink'
on conflict (raffle_id, number) do nothing;

insert into public.publication_posts (type, title, subtitle, payload)
select 'catalog', 'Nuestros favoritos de la semana', 'Cuidado capilar y belleza', '{}'::jsonb
where not exists (
  select 1 from public.publication_posts where title = 'Nuestros favoritos de la semana'
);
