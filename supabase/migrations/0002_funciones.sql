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
