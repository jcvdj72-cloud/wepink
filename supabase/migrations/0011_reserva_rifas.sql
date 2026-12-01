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