-- ============================================================
-- WePink — Fase 1 (archivo combinado)
-- Pega TODO este archivo en el SQL Editor de Supabase y ejecútalo.
-- Luego ejecuta supabase/crear_admin.sql y supabase/tests/pruebas_fase1.sql
-- ============================================================

-- ===== 0001_esquema.sql =====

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

-- ===== 0002_funciones.sql =====

-- ============================================================
-- WePink — Fase 1 · Funciones transaccionales
-- SECURITY DEFINER + sin triggers. Ejecutar después de 0001.
-- ============================================================

-- ---------- Reserva atómica (catálogo, rifas o venta en vivo) ----------
create or replace function public.create_reservation(
  p_customer_name text,
  p_customer_phone text,
  p_items jsonb,
  p_origin public.reservation_origin default 'catalog',
  p_notes text default null
)
returns table (
  out_reservation_id uuid,
  out_code text,
  out_total numeric,
  out_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_ttl integer := 120;
  v_res_id uuid := gen_random_uuid();
  v_code text;
  v_status public.reservation_status;
  v_total numeric(12, 2) := 0;
  v_expires timestamptz;
  v_item jsonb;
  v_product public.products%rowtype;
  v_number public.raffle_numbers%rowtype;
  v_raffle public.raffles%rowtype;
  v_qty integer;
  v_subtotal numeric(12, 2);
  v_items_count integer := 0;
  v_attempt integer := 0;
begin
  if length(v_name) < 2 then
    raise exception 'Escribe tu nombre para la reserva.' using errcode = 'P0001';
  end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Escribe un número de WhatsApp válido.' using errcode = 'P0001';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu reserva está vacía.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 20 then
    raise exception 'Una reserva no puede tener más de 20 ítems.' using errcode = 'P0001';
  end if;

  select coalesce(ss.reservation_ttl_minutes, 120) into v_ttl
  from public.store_settings ss where ss.id = 1;

  v_expires := now() + make_interval(mins => coalesce(v_ttl, 120));
  v_status := case
    when coalesce(p_origin, 'catalog') in ('live', 'whatsapp')
      then 'new'::public.reservation_status
    else 'pending_payment'::public.reservation_status
  end;

  loop
    v_attempt := v_attempt + 1;
    v_code := 'BH-' || upper(substr(md5(random()::text || clock_timestamp()::text || v_res_id::text), 1, 4));
    exit when not exists (select 1 from public.reservations r where r.code = v_code);
    if v_attempt >= 12 then
      raise exception 'No pudimos generar el código de la reserva. Intenta otra vez.' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.reservations (
    id, code, customer_name, customer_phone, origin, status, total, notes,
    expires_at, created_at, updated_at
  ) values (
    v_res_id, v_code, v_name, v_phone, coalesce(p_origin, 'catalog'), v_status, 0,
    nullif(btrim(coalesce(p_notes, '')), ''), v_expires, now(), now()
  );

  -- Productos: bloqueo en orden estable para evitar interbloqueos.
  for v_item in
    select t.value
    from jsonb_array_elements(p_items) as t(value)
    where nullif(t.value ->> 'product_id', '') is not null
    order by t.value ->> 'product_id'
  loop
    v_qty := greatest(coalesce(nullif(v_item ->> 'quantity', '')::integer, 1), 1);

    select p.* into v_product
    from public.products p
    where p.id = (v_item ->> 'product_id')::uuid
    for update;

    if not found then
      raise exception 'Uno de los productos ya no existe.' using errcode = 'P0001';
    end if;
    if not v_product.is_active then
      raise exception 'El producto "%" ya no está disponible.', v_product.name using errcode = 'P0001';
    end if;
    if v_product.availability = 'sold_out' then
      raise exception 'El producto "%" está agotado.', v_product.name using errcode = 'P0001';
    end if;

    if v_product.availability <> 'made_to_order' then
      if v_product.stock < v_qty then
        raise exception 'Solo quedan % de "%".', v_product.stock, v_product.name using errcode = 'P0001';
      end if;
      update public.products p
      set stock = p.stock - v_qty,
          availability = case
            when p.stock - v_qty <= 0 then 'sold_out'::public.product_availability
            else p.availability
          end,
          updated_at = now()
      where p.id = v_product.id;
    end if;

    v_subtotal := round(v_product.price * v_qty, 2);
    v_total := v_total + v_subtotal;

    insert into public.reservation_items (
      reservation_id, kind, product_id, description, quantity,
      unit_price, subtotal, restock_on_cancel
    ) values (
      v_res_id, 'product', v_product.id, v_product.name, v_qty,
      v_product.price, v_subtotal, v_product.availability <> 'made_to_order'
    );

    v_items_count := v_items_count + 1;
  end loop;

  -- Números de rifa: bloqueo en orden estable.
  for v_item in
    select t.value
    from jsonb_array_elements(p_items) as t(value)
    where nullif(t.value ->> 'raffle_number_id', '') is not null
    order by t.value ->> 'raffle_number_id'
  loop
    select rn.* into v_number
    from public.raffle_numbers rn
    where rn.id = (v_item ->> 'raffle_number_id')::uuid
    for update;

    if not found then
      raise exception 'El número de rifa ya no existe.' using errcode = 'P0001';
    end if;

    select rf.* into v_raffle from public.raffles rf where rf.id = v_number.raffle_id;

    if v_raffle.status <> 'active' then
      raise exception 'La rifa "%" ya no está disponible.', v_raffle.title using errcode = 'P0001';
    end if;
    if v_number.status <> 'available' then
      raise exception 'El número % ya fue tomado.', v_number.number using errcode = 'P0001';
    end if;

    update public.raffle_numbers rn
    set status = 'reserved',
        reservation_id = v_res_id,
        buyer_name = v_name,
        buyer_phone = v_phone,
        updated_at = now()
    where rn.id = v_number.id;

    v_subtotal := v_raffle.price_per_number;
    v_total := v_total + v_subtotal;

    insert into public.reservation_items (
      reservation_id, kind, raffle_number_id, description, quantity,
      unit_price, subtotal, restock_on_cancel
    ) values (
      v_res_id, 'raffle_number', v_number.id,
      'Número ' || v_number.number || ' · ' || v_raffle.title,
      1, v_raffle.price_per_number, v_subtotal, false
    );

    v_items_count := v_items_count + 1;
  end loop;

  if v_items_count = 0 then
    raise exception 'Tu reserva no tiene productos válidos.' using errcode = 'P0001';
  end if;

  update public.reservations r
  set total = v_total, updated_at = now()
  where r.id = v_res_id;

  return query select v_res_id, v_code, v_total, v_expires;
end;
$$;

-- ---------- Generar números de una rifa (idempotente) ----------
create or replace function public.create_raffle_numbers(
  p_raffle_id uuid,
  p_from integer default 1,
  p_to integer default null
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_total integer;
  v_to integer;
  v_inserted integer := 0;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select rf.total_numbers into v_total from public.raffles rf where rf.id = p_raffle_id;
  if v_total is null then
    raise exception 'La rifa no existe.' using errcode = 'P0001';
  end if;

  v_to := coalesce(p_to, v_total);
  if p_from < 1 or v_to > v_total or p_from > v_to then
    raise exception 'El rango debe estar entre 1 y %.', v_total using errcode = 'P0001';
  end if;

  insert into public.raffle_numbers (raffle_id, number)
  select p_raffle_id, n from generate_series(p_from, v_to) as n
  on conflict (raffle_id, number) do nothing;

  get diagnostics v_inserted = row_count;

  update public.raffles rf set updated_at = now() where rf.id = p_raffle_id;
  return v_inserted;
end;
$$;

-- ---------- Cancelar (libera stock y números) ----------
create or replace function public.cancel_reservation(
  p_reservation_id uuid,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_res public.reservations%rowtype;
  v_item public.reservation_items%rowtype;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select r.* into v_res from public.reservations r where r.id = p_reservation_id for update;
  if not found then
    raise exception 'La reserva no existe.' using errcode = 'P0001';
  end if;
  if v_res.status = 'cancelled' then
    return;
  end if;
  if v_res.status = 'delivered' then
    raise exception 'Una reserva entregada no se puede cancelar.' using errcode = 'P0001';
  end if;

  for v_item in
    select * from public.reservation_items ri where ri.reservation_id = p_reservation_id
  loop
    if v_item.kind = 'product' and v_item.product_id is not null and v_item.restock_on_cancel then
      update public.products p
      set stock = p.stock + v_item.quantity,
          availability = case
            when p.availability = 'sold_out' then 'available'::public.product_availability
            else p.availability
          end,
          updated_at = now()
      where p.id = v_item.product_id;
    elsif v_item.kind = 'raffle_number' and v_item.raffle_number_id is not null then
      update public.raffle_numbers rn
      set status = 'available',
          reservation_id = null,
          buyer_name = null,
          buyer_phone = null,
          paid_at = null,
          updated_at = now()
      where rn.id = v_item.raffle_number_id
        and rn.reservation_id = p_reservation_id;
    end if;
  end loop;

  update public.reservations r
  set status = 'cancelled',
      cancelled_at = now(),
      cancellation_reason = nullif(btrim(coalesce(p_reason, '')), ''),
      expires_at = null,
      updated_at = now()
  where r.id = p_reservation_id;
end;
$$;

-- ---------- Confirmar pago ----------
create or replace function public.confirm_payment(p_reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.reservation_status;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select r.status into v_status from public.reservations r where r.id = p_reservation_id for update;
  if v_status is null then
    raise exception 'La reserva no existe.' using errcode = 'P0001';
  end if;
  if v_status = 'confirmed' then
    return;
  end if;
  if v_status not in ('new', 'pending_payment', 'proof_sent') then
    raise exception 'No se puede confirmar una reserva en estado %.', v_status using errcode = 'P0001';
  end if;

  update public.reservations r
  set status = 'confirmed', confirmed_at = now(), expires_at = null, updated_at = now()
  where r.id = p_reservation_id;

  update public.raffle_numbers rn
  set status = 'paid', paid_at = now(), updated_at = now()
  where rn.reservation_id = p_reservation_id;

  update public.payment_proofs pp
  set reviewed_at = now()
  where pp.reservation_id = p_reservation_id and pp.reviewed_at is null;
end;
$$;

-- ---------- Marcar entregada (acción separada de confirmar pago) ----------
create or replace function public.mark_delivered(p_reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.reservation_status;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select r.status into v_status from public.reservations r where r.id = p_reservation_id for update;
  if v_status is null then
    raise exception 'La reserva no existe.' using errcode = 'P0001';
  end if;
  if v_status = 'delivered' then
    return;
  end if;
  if v_status <> 'confirmed' then
    raise exception 'Primero confirma el pago de la reserva.' using errcode = 'P0001';
  end if;

  update public.reservations r
  set status = 'delivered', delivered_at = now(), updated_at = now()
  where r.id = p_reservation_id;
end;
$$;

-- ---------- Registrar comprobante (solo servidor) ----------
create or replace function public.register_payment_proof(
  p_reservation_id uuid,
  p_storage_path text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status public.reservation_status;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;
  if nullif(btrim(coalesce(p_storage_path, '')), '') is null then
    raise exception 'Falta la imagen del comprobante.' using errcode = 'P0001';
  end if;

  select r.status into v_status from public.reservations r where r.id = p_reservation_id for update;
  if v_status is null then
    raise exception 'La reserva no existe.' using errcode = 'P0001';
  end if;
  if v_status in ('cancelled', 'delivered') then
    raise exception 'Esta reserva ya no recibe comprobantes.' using errcode = 'P0001';
  end if;

  insert into public.payment_proofs (reservation_id, storage_path)
  values (p_reservation_id, p_storage_path);

  update public.reservations r
  set status = 'proof_sent', expires_at = null, updated_at = now()
  where r.id = p_reservation_id;
end;
$$;

-- ---------- Vencer reservas sin pago ----------
create or replace function public.expire_reservations()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_count integer := 0;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  for v_id in
    select r.id
    from public.reservations r
    where r.status in ('new', 'pending_payment')
      and r.expires_at is not null
      and r.expires_at < now()
    order by r.expires_at
    for update skip locked
  loop
    perform public.cancel_reservation(v_id, 'Vencida por falta de pago');
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- ---------- Permisos ----------
revoke all on function public.create_reservation(text, text, jsonb, public.reservation_origin, text) from public;
grant execute on function public.create_reservation(text, text, jsonb, public.reservation_origin, text)
  to anon, authenticated, service_role;

revoke all on function public.create_raffle_numbers(uuid, integer, integer) from public, anon;
grant execute on function public.create_raffle_numbers(uuid, integer, integer) to authenticated, service_role;

revoke all on function public.cancel_reservation(uuid, text) from public, anon;
grant execute on function public.cancel_reservation(uuid, text) to authenticated, service_role;

revoke all on function public.confirm_payment(uuid) from public, anon;
grant execute on function public.confirm_payment(uuid) to authenticated, service_role;

revoke all on function public.mark_delivered(uuid) from public, anon;
grant execute on function public.mark_delivered(uuid) to authenticated, service_role;

revoke all on function public.register_payment_proof(uuid, text) from public, anon, authenticated;
grant execute on function public.register_payment_proof(uuid, text) to service_role;

revoke all on function public.expire_reservations() from public, anon, authenticated;
grant execute on function public.expire_reservations() to service_role;

-- ===== 0003_storage.sql =====

-- ============================================================
-- WePink — Fase 1 · Storage
-- Público: catálogo, logo y QR. Privado: comprobantes.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('catalogo', 'catalogo', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('comprobantes', 'comprobantes', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Lectura pública del catálogo (fotos, logo y QR)
drop policy if exists "catalogo lectura publica" on storage.objects;
create policy "catalogo lectura publica" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'catalogo');

-- Solo la administradora sube o cambia archivos del catálogo
drop policy if exists "catalogo escritura admin" on storage.objects;
create policy "catalogo escritura admin" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'catalogo' and public.is_admin());

drop policy if exists "catalogo cambio admin" on storage.objects;
create policy "catalogo cambio admin" on storage.objects
  for update to authenticated
  using (bucket_id = 'catalogo' and public.is_admin())
  with check (bucket_id = 'catalogo' and public.is_admin());

drop policy if exists "catalogo borrado admin" on storage.objects;
create policy "catalogo borrado admin" on storage.objects
  for delete to authenticated
  using (bucket_id = 'catalogo' and public.is_admin());

-- Comprobantes: nadie público. La subida va por el servidor (service_role)
-- y la lectura se hace con URL firmada desde el panel.
drop policy if exists "comprobantes lectura admin" on storage.objects;
create policy "comprobantes lectura admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'comprobantes' and public.is_admin());

-- ===== 0004_seed.sql =====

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
  '59178284407',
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

-- ===== 0005_ajustes_fase2.sql =====

-- ============================================================
-- WePink — Fase 2 · Ajustes de la tienda
-- Cambia el WhatsApp de ejemplo por el número real.
-- ============================================================

update public.store_settings
set whatsapp = '59178284407',
    updated_at = now()
where id = 1
  and (whatsapp is null or whatsapp in ('59170000000', '+59170000000'));

select whatsapp as whatsapp_actual from public.store_settings where id = 1;

-- ===== 0006_grants_publicos.sql =====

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

-- ===== 0007_grants_privados.sql =====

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

-- ===== 0008_grants_escritura.sql =====

-- ============================================================
-- WePink — Permisos de escritura para el panel (admin)
-- RLS ya filtra por is_admin(); aquí damos los GRANT que faltaban.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant insert, update, delete on public.products          to authenticated;
grant insert, update, delete on public.categories        to authenticated;
grant insert, update, delete on public.raffles           to authenticated;
grant insert, update, delete on public.raffle_numbers    to authenticated;
grant insert, update, delete on public.store_settings    to authenticated;
grant insert, update, delete on public.publication_posts to authenticated;

-- ===== 0009_limpiar_productos.sql =====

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

-- ===== 0010_catalogo_real.sql =====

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

-- ===== 0011_reserva_rifas.sql =====

-- ============================================================
-- WePink — Reservar números de rifa (público)
-- SECURITY DEFINER, transaccional, sin doble reserva.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

create or replace function public.reserve_raffle_numbers(
  p_raffle_id uuid,
  p_numbers integer[],
  p_customer_name text,
  p_customer_phone text
)
returns table (
  out_reservation_id uuid,
  out_code text,
  out_total numeric,
  out_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := btrim(coalesce(p_customer_phone, ''));
  v_ttl integer := 120;
  v_res uuid := gen_random_uuid();
  v_code text;
  v_expires timestamptz;
  v_total numeric(12, 2) := 0;
  v_n integer;
  v_attempt integer := 0;
  v_raffle public.raffles%rowtype;
  v_number public.raffle_numbers%rowtype;
begin
  if length(v_name) < 2 then
    raise exception 'Escribe tu nombre para la reserva.' using errcode = 'P0001';
  end if;
  if length(regexp_replace(v_phone, '[^0-9]', '', 'g')) < 7 then
    raise exception 'Escribe un número de WhatsApp válido.' using errcode = 'P0001';
  end if;
  if p_numbers is null or array_length(p_numbers, 1) is null then
    raise exception 'Elige al menos un número.' using errcode = 'P0001';
  end if;
  if array_length(p_numbers, 1) > 20 then
    raise exception 'Una reserva no puede tener más de 20 números.' using errcode = 'P0001';
  end if;

  select coalesce(reservation_ttl_minutes, 120) into v_ttl
  from public.store_settings where id = 1;
  v_expires := now() + make_interval(mins => coalesce(v_ttl, 120));

  select * into v_raffle from public.raffles where id = p_raffle_id;
  if not found or v_raffle.status <> 'active' then
    raise exception 'La rifa ya no está disponible.' using errcode = 'P0001';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_code := 'BH-' || upper(substr(md5(random()::text || clock_timestamp()::text || v_res::text), 1, 4));
    exit when not exists (select 1 from public.reservations r where r.code = v_code);
    if v_attempt >= 12 then
      raise exception 'No pudimos generar el código de la reserva.' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.reservations (
    id, code, customer_name, customer_phone, origin, status, total,
    expires_at, created_at, updated_at
  ) values (
    v_res, v_code, v_name, v_phone, 'raffle', 'pending_payment', 0,
    v_expires, now(), now()
  );

  foreach v_n in array p_numbers loop
    select * into v_number
    from public.raffle_numbers
    where raffle_id = p_raffle_id and number = v_n
    for update;

    if not found then
      raise exception 'El número % no existe.', v_n using errcode = 'P0001';
    end if;
    if v_number.status <> 'available' then
      raise exception 'El número % ya fue tomado.', v_n using errcode = 'P0001';
    end if;

    update public.raffle_numbers
    set status = 'reserved',
        reservation_id = v_res,
        buyer_name = v_name,
        buyer_phone = v_phone,
        updated_at = now()
    where id = v_number.id;

    v_total := v_total + v_raffle.price_per_number;

    insert into public.reservation_items (
      reservation_id, kind, raffle_number_id, description, quantity,
      unit_price, subtotal, restock_on_cancel
    ) values (
      v_res, 'raffle_number', v_number.id,
      'Número ' || v_number.number || ' · ' || v_raffle.title,
      1, v_raffle.price_per_number, v_raffle.price_per_number, false
    );
  end loop;

  update public.reservations r
  set total = v_total, updated_at = now()
  where r.id = v_res;

  return query select v_res, v_code, v_total, v_expires;
end;
$$;

grant execute on function public.reserve_raffle_numbers(uuid, integer[], text, text)
  to anon, authenticated, service_role;

-- ===== 0012_rifas_personalizacion.sql =====

-- ============================================================
-- WePink — Personalización visual de rifas
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

alter table public.raffles
  add column if not exists subtitle text,
  add column if not exists rules text,
  add column if not exists badge text,
  add column if not exists product_id uuid references public.products(id) on delete set null,
  add column if not exists prize_image_url text,
  add column if not exists columns_count integer not null default 10 check (columns_count between 4 and 20),
  add column if not exists card_bg text not null default '#FFFFFF',
  add column if not exists accent text not null default '#D4AF37',
  add column if not exists available_color text not null default '#FFFFFF',
  add column if not exists reserved_color text not null default '#F3E3B3',
  add column if not exists paid_color text not null default '#1f7a45',
  add column if not exists occupied_display text not null default 'emoji'
    check (occupied_display in ('name', 'emoji')),
  add column if not exists occupied_emoji text not null default '💖';

drop view if exists public.public_raffle_board;

create view public.public_raffle_board
with (security_invoker = false) as
select
  rf.id,
  rf.title,
  rf.description,
  rf.subtitle,
  rf.rules,
  rf.badge,
  rf.image_url,
  rf.prize_image_url,
  rf.product_id,
  rf.price_per_number,
  rf.total_numbers,
  rf.draw_at,
  rf.status,
  rf.show_buyer_names,
  rf.occupied_display,
  rf.occupied_emoji,
  rf.columns_count,
  rf.card_bg,
  rf.accent,
  rf.available_color,
  rf.reserved_color,
  rf.paid_color,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'number', rn.number,
        'status', rn.status,
        'buyer_name', case when rf.show_buyer_names then rn.buyer_name else null end,
        'display', case
          when rn.status = 'available' then null
          when rf.show_buyer_names then rn.buyer_name
          else rf.occupied_emoji
        end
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

grant select on public.public_raffle_board to anon, authenticated;

notify pgrst, 'reload schema';

-- ===== 0013_expiracion_grant.sql =====

-- ============================================================
-- WePink — Permitir ejecutar la expiración de reservas
-- La función expire_reservations() ya existe (0002) y es SECURITY DEFINER;
-- se invoca desde el panel (lógica de servidor, sin triggers).
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

grant execute on function public.expire_reservations() to authenticated;

-- ===== 0014_compras_gastos.sql =====

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  quantity integer not null check (quantity > 0),
  cost numeric(12,2) not null default 0 check (cost >= 0),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  amount numeric(12,2) not null check (amount >= 0),
  description text not null default 'Gasto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.purchases enable row level security;
alter table public.expenses enable row level security;
drop policy if exists "purchases admin" on public.purchases;
create policy "purchases admin" on public.purchases for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "expenses admin" on public.expenses;
create policy "expenses admin" on public.expenses for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.purchases from anon;
revoke all on public.expenses from anon;
grant select, insert, update, delete on public.purchases to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;

-- ===== 0015_sorteo_rifas.sql =====

-- ============================================================
-- WePink — Sorteo de rifas
-- Columnas de ganadores + RPC transaccional (sin triggers).
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

alter table public.raffles
  add column if not exists winners_count integer not null default 1
    check (winners_count between 1 and 100),
  add column if not exists winning_numbers integer[] not null default '{}',
  add column if not exists drawn_at timestamptz;

-- ---------- Sortear ganadores (solo números pagados) ----------
create or replace function public.draw_raffle_winners(
  p_raffle_id uuid,
  p_winners integer default null
)
returns table (
  number integer,
  buyer_name text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_count integer;
  v_raffle public.raffles%rowtype;
begin
  if not public.is_admin_or_service() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;

  select * into v_raffle from public.raffles rf where rf.id = p_raffle_id for update;
  if not found then
    raise exception 'La rifa no existe.' using errcode = 'P0001';
  end if;
  if v_raffle.status <> 'active' then
    raise exception 'La rifa no está activa.' using errcode = 'P0001';
  end if;

  v_count := least(greatest(coalesce(p_winners, v_raffle.winners_count), 1), 100);

  if not exists (
    select 1 from public.raffle_numbers rn
    where rn.raffle_id = p_raffle_id and rn.status = 'paid'
  ) then
    raise exception 'No hay números pagados para sortear.' using errcode = 'P0001';
  end if;

  return query
  with picked as materialized (
    select rn.number, rn.buyer_name
    from public.raffle_numbers rn
    where rn.raffle_id = p_raffle_id and rn.status = 'paid'
    order by random()
    limit v_count
  ),
  upd as (
    update public.raffles rf
    set winning_numbers = array(select p.number from picked p),
        drawn_at = now(),
        status = 'finished',
        updated_at = now()
    where rf.id = p_raffle_id
    returning rf.id
  )
  select p.number, p.buyer_name
  from picked p, upd;
end;
$$;

revoke all on function public.draw_raffle_winners(uuid, integer) from public, anon;
grant execute on function public.draw_raffle_winners(uuid, integer)
  to authenticated, service_role;

-- ---------- Vista pública con ganadores ----------
create or replace view public.public_raffle_board
with (security_invoker = false) as
select
  rf.id,
  rf.title,
  rf.description,
  rf.subtitle,
  rf.rules,
  rf.badge,
  rf.image_url,
  rf.prize_image_url,
  rf.product_id,
  rf.price_per_number,
  rf.total_numbers,
  rf.draw_at,
  rf.status,
  rf.show_buyer_names,
  rf.occupied_display,
  rf.occupied_emoji,
  rf.columns_count,
  rf.card_bg,
  rf.accent,
  rf.available_color,
  rf.reserved_color,
  rf.paid_color,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'number', rn.number,
        'status', rn.status,
        'buyer_name', case when rf.show_buyer_names then rn.buyer_name else null end,
        'display', case
          when rn.status = 'available' then null
          when rf.show_buyer_names then rn.buyer_name
          else rf.occupied_emoji
        end
      ) order by rn.number
    ) filter (where rn.id is not null),
    '[]'::jsonb
  ) as numbers,
  count(rn.id) filter (where rn.status <> 'available') as taken_count,
  count(rn.id) filter (where rn.status = 'available') as available_count,
  rf.winners_count,
  rf.winning_numbers,
  rf.drawn_at
from public.raffles rf
left join public.raffle_numbers rn on rn.raffle_id = rf.id
where rf.status in ('active', 'finished')
group by rf.id;

grant select on public.public_raffle_board to anon, authenticated;

notify pgrst, 'reload schema';

-- ===== 0016_vista_rifas_fechas.sql =====

-- ============================================================
-- WePink — Vista pública de rifas con fechas
-- Agrega created_at/updated_at para el fallback de vigencia.
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

create or replace view public.public_raffle_board
with (security_invoker = false) as
select
  rf.id,
  rf.title,
  rf.description,
  rf.subtitle,
  rf.rules,
  rf.badge,
  rf.image_url,
  rf.prize_image_url,
  rf.product_id,
  rf.price_per_number,
  rf.total_numbers,
  rf.draw_at,
  rf.status,
  rf.show_buyer_names,
  rf.occupied_display,
  rf.occupied_emoji,
  rf.columns_count,
  rf.card_bg,
  rf.accent,
  rf.available_color,
  rf.reserved_color,
  rf.paid_color,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'number', rn.number,
        'status', rn.status,
        'buyer_name', case when rf.show_buyer_names then rn.buyer_name else null end,
        'display', case
          when rn.status = 'available' then null
          when rf.show_buyer_names then rn.buyer_name
          else rf.occupied_emoji
        end
      ) order by rn.number
    ) filter (where rn.id is not null),
    '[]'::jsonb
  ) as numbers,
  count(rn.id) filter (where rn.status <> 'available') as taken_count,
  count(rn.id) filter (where rn.status = 'available') as available_count,
  rf.winners_count,
  rf.winning_numbers,
  rf.drawn_at,
  rf.created_at,
  rf.updated_at
from public.raffles rf
left join public.raffle_numbers rn on rn.raffle_id = rf.id
where rf.status in ('active', 'finished')
group by rf.id;

grant select on public.public_raffle_board to anon, authenticated;

notify pgrst, 'reload schema';
