-- ============================================================
-- WePink — Fase 1 · Esquema base
-- Sin triggers: updated_at se mantiene en RPCs y acciones de servidor.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

-- ---------- Tipos ----------
do $$ begin
  create type public.reservation_status as enum
    ('new', 'pending_payment', 'proof_sent', 'confirmed', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reservation_origin as enum
    ('catalog', 'live', 'whatsapp', 'raffle');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_availability as enum
    ('available', 'sold_out', 'made_to_order');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.raffle_status as enum
    ('draft', 'active', 'finished', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.raffle_number_status as enum
    ('available', 'reserved', 'paid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.reservation_item_kind as enum
    ('product', 'raffle_number');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.publication_type as enum
    ('product', 'catalog', 'new_arrivals', 'raffle');
exception when duplicate_object then null; end $$;

-- ---------- Administración ----------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.admin_users a
    where a.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_admin_or_service()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_admin() or coalesce(auth.role() = 'service_role', false);
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_admin_or_service() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;
grant execute on function public.is_admin_or_service() to anon, authenticated, service_role;

-- ---------- Ajustes de la tienda ----------
create table if not exists public.store_settings (
  id smallint primary key default 1,
  store_name text not null default 'WePink',
  tagline text,
  whatsapp text,
  instagram text,
  logo_url text,
  qr_image_url text,
  payment_instructions text,
  currency text not null default 'Bs.',
  timezone text not null default 'America/La_Paz',
  reservation_ttl_minutes integer not null default 120,
  theme_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_settings_single_row check (id = 1),
  constraint store_settings_ttl check (reservation_ttl_minutes between 5 and 10080)
);

-- ---------- Catálogo ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  availability public.product_availability not null default 'available',
  images text[] not null default '{}',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Rifas ----------
create table if not exists public.raffles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text,
  price_per_number numeric(10, 2) not null check (price_per_number >= 0),
  total_numbers integer not null check (total_numbers between 1 and 100000),
  draw_at timestamptz,
  status public.raffle_status not null default 'draft',
  show_buyer_names boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Reservas ----------
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^BH-[A-Z0-9]{4,8}$'),
  customer_name text not null,
  customer_phone text not null,
  origin public.reservation_origin not null default 'catalog',
  status public.reservation_status not null default 'new',
  total numeric(10, 2) not null default 0 check (total >= 0),
  notes text,
  cancellation_reason text,
  expires_at timestamptz,
  confirmed_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.raffle_numbers (
  id uuid primary key default gen_random_uuid(),
  raffle_id uuid not null references public.raffles (id) on delete restrict,
  number integer not null check (number > 0),
  status public.raffle_number_status not null default 'available',
  reservation_id uuid references public.reservations (id) on delete set null,
  buyer_name text,
  buyer_phone text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (raffle_id, number)
);

create table if not exists public.reservation_items (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations (id) on delete restrict,
  kind public.reservation_item_kind not null,
  product_id uuid references public.products (id) on delete restrict,
  raffle_number_id uuid references public.raffle_numbers (id) on delete restrict,
  description text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  restock_on_cancel boolean not null default true,
  created_at timestamptz not null default now(),
  constraint reservation_items_kind_ref check (
    (kind = 'product' and product_id is not null and raffle_number_id is null)
    or
    (kind = 'raffle_number' and raffle_number_id is not null and product_id is null and quantity = 1)
  )
);

create table if not exists public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  storage_path text not null,
  note text,
  uploaded_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- ---------- Publicaciones ----------
create table if not exists public.publication_posts (
  id uuid primary key default gen_random_uuid(),
  type public.publication_type not null,
  title text not null,
  subtitle text,
  image_url text,
  payload jsonb not null default '{}'::jsonb,
  product_id uuid references public.products (id) on delete set null,
  raffle_id uuid references public.raffles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Índices ----------
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_idx on public.products (is_active) where is_active;
create index if not exists reservations_status_idx on public.reservations (status);
create index if not exists reservations_expires_idx on public.reservations (expires_at)
  where status in ('new', 'pending_payment');
create index if not exists reservations_phone_idx on public.reservations (customer_phone);
create index if not exists raffle_numbers_raffle_idx on public.raffle_numbers (raffle_id, status);
create index if not exists reservation_items_reservation_idx on public.reservation_items (reservation_id);
create unique index if not exists reservation_items_raffle_unique
  on public.reservation_items (raffle_number_id) where raffle_number_id is not null;
create index if not exists payment_proofs_reservation_idx on public.payment_proofs (reservation_id);

-- ---------- Cartilla pública (sin datos privados) ----------
create or replace view public.public_raffle_board
with (security_invoker = false)
as
select
  rf.id,
  rf.title,
  rf.description,
  rf.image_url,
  rf.price_per_number,
  rf.total_numbers,
  rf.draw_at,
  rf.status,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'number', rn.number,
        'status', rn.status,
        'buyer_name', case when rf.show_buyer_names then rn.buyer_name else null end
      ) order by rn.number
    ) filter (where rn.id is not null),
    '[]'::jsonb
  ) as numbers,
  count(rn.id) filter (where rn.status <> 'available') as taken_count,
  count(rn.id) filter (where rn.status = 'available') as available_count
from public.raffles rf
left join public.raffle_numbers rn on rn.raffle_id = rf.id
where rf.status in ('active', 'finished')
group by rf.id;

revoke all on public.public_raffle_board from anon, authenticated;
grant select on public.public_raffle_board to anon, authenticated;

-- ---------- Seguridad (RLS) ----------
alter table public.admin_users enable row level security;
alter table public.store_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.raffles enable row level security;
alter table public.raffle_numbers enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_items enable row level security;
alter table public.payment_proofs enable row level security;
alter table public.publication_posts enable row level security;

-- Sin escrituras anónimas directas: todo pasa por RPC o servidor.
revoke insert, update, delete on public.store_settings from anon;
revoke insert, update, delete on public.categories from anon;
revoke insert, update, delete on public.products from anon;
revoke insert, update, delete on public.raffles from anon;
revoke insert, update, delete on public.raffle_numbers from anon;
revoke insert, update, delete on public.reservations from anon;
revoke insert, update, delete on public.reservation_items from anon;
revoke insert, update, delete on public.payment_proofs from anon;
revoke insert, update, delete on public.publication_posts from anon;
revoke all on public.admin_users from anon;
revoke select on public.raffle_numbers from anon;

-- Ajustes
drop policy if exists "settings lectura publica" on public.store_settings;
create policy "settings lectura publica" on public.store_settings
  for select to anon, authenticated using (true);

drop policy if exists "settings admin" on public.store_settings;
create policy "settings admin" on public.store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Categorías
drop policy if exists "categories lectura publica" on public.categories;
create policy "categories lectura publica" on public.categories
  for select to anon, authenticated using (is_active);

drop policy if exists "categories admin" on public.categories;
create policy "categories admin" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Productos
drop policy if exists "products lectura publica" on public.products;
create policy "products lectura publica" on public.products
  for select to anon, authenticated using (is_active);

drop policy if exists "products admin" on public.products;
create policy "products admin" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Rifas
drop policy if exists "raffles lectura publica" on public.raffles;
create policy "raffles lectura publica" on public.raffles
  for select to anon, authenticated using (status = 'active');

drop policy if exists "raffles admin" on public.raffles;
create policy "raffles admin" on public.raffles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Números de rifa: solo panel (la cartilla pública usa la vista)
drop policy if exists "raffle_numbers admin" on public.raffle_numbers;
create policy "raffle_numbers admin" on public.raffle_numbers
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Reservas, ítems y comprobantes: privados
drop policy if exists "reservations admin" on public.reservations;
create policy "reservations admin" on public.reservations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "reservation_items admin" on public.reservation_items;
create policy "reservation_items admin" on public.reservation_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "payment_proofs admin" on public.payment_proofs;
create policy "payment_proofs admin" on public.payment_proofs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Publicaciones
drop policy if exists "publication_posts admin" on public.publication_posts;
create policy "publication_posts admin" on public.publication_posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Administradoras
drop policy if exists "admin_users lectura admin" on public.admin_users;
create policy "admin_users lectura admin" on public.admin_users
  for select to authenticated using (public.is_admin());
