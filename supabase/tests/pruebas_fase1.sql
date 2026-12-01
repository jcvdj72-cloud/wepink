-- ============================================================
-- WePink — Fase 1 · Pruebas clave
-- Se ejecutan dentro de una transacción y terminan con ROLLBACK:
-- no dejan datos. Ejecutar después de las migraciones y el seed.
-- ============================================================

begin;

-- Simula una llamada del servidor (service_role) para las RPC de panel.
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

-- ---------- 1) Reserva descuenta stock y cancelar lo devuelve ----------
do $$
declare
  v_product uuid;
  v_stock integer;
  v_res uuid;
  v_total numeric;
begin
  select p.id, p.stock into v_product, v_stock
  from public.products p where p.slug = 'shampoo-solido-romero';

  select f.out_reservation_id, f.out_total into v_res, v_total
  from public.create_reservation(
    'Clienta de prueba', '59170000001',
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 2)),
    'catalog'
  ) f;

  if v_total <> 90.00 then
    raise exception 'FALLO 1: total esperado 90.00, recibido %', v_total;
  end if;
  if (select p.stock from public.products p where p.id = v_product) <> v_stock - 2 then
    raise exception 'FALLO 1: el stock no descontó 2 unidades';
  end if;

  perform public.cancel_reservation(v_res, 'Prueba de cancelación');

  if (select p.stock from public.products p where p.id = v_product) <> v_stock then
    raise exception 'FALLO 1: el stock no se repuso al cancelar';
  end if;
  if (select r.status from public.reservations r where r.id = v_res) <> 'cancelled' then
    raise exception 'FALLO 1: la reserva no quedó cancelada';
  end if;

  raise notice 'OK 1: stock descontado y repuesto al cancelar';
end $$;

-- ---------- 2) No hay doble reserva del mismo stock ----------
do $$
declare
  v_product uuid;
  v_res uuid;
begin
  select p.id into v_product from public.products p where p.slug = 'serum-facial-vitamina-c';

  select f.out_reservation_id into v_res
  from public.create_reservation(
    'Clienta de prueba', '59170000002',
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 3)),
    'catalog'
  ) f;

  begin
    perform public.create_reservation(
      'Otra clienta', '59170000003',
      jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 1)),
      'catalog'
    );
    raise exception 'FALLO 2: se permitió reservar sin stock';
  exception
    when others then
      if sqlerrm like 'FALLO 2:%' then raise; end if;
  end;

  perform public.cancel_reservation(v_res, 'Fin de prueba 2');
  raise notice 'OK 2: la doble reserva fue rechazada';
end $$;

-- ---------- 3) "Por encargo" no mueve stock ----------
do $$
declare
  v_product uuid;
  v_stock integer;
  v_res uuid;
begin
  select p.id, p.stock into v_product, v_stock
  from public.products p where p.slug = 'aceite-capilar-argan';

  select f.out_reservation_id into v_res
  from public.create_reservation(
    'Clienta de prueba', '59170000004',
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 2)),
    'catalog'
  ) f;

  if (select p.stock from public.products p where p.id = v_product) <> v_stock then
    raise exception 'FALLO 3: "Por encargo" descontó stock';
  end if;

  perform public.cancel_reservation(v_res, 'Fin de prueba 3');

  if (select p.stock from public.products p where p.id = v_product) <> v_stock then
    raise exception 'FALLO 3: "Por encargo" repuso stock al cancelar';
  end if;

  raise notice 'OK 3: "Por encargo" no toca el stock';
end $$;

-- ---------- 4) Número de rifa: reserva única y liberación ----------
do $$
declare
  v_raffle uuid;
  v_number uuid;
  v_res uuid;
  v_board jsonb;
begin
  select rf.id into v_raffle from public.raffles rf
  where rf.title = 'Rifa de lanzamiento WePink';
  select rn.id into v_number from public.raffle_numbers rn
  where rn.raffle_id = v_raffle and rn.number = 1;

  select f.out_reservation_id into v_res
  from public.create_reservation(
    'Clienta Rifa', '59170000005',
    jsonb_build_array(jsonb_build_object('raffle_number_id', v_number)),
    'catalog'
  ) f;

  if (select rn.status from public.raffle_numbers rn where rn.id = v_number) <> 'reserved' then
    raise exception 'FALLO 4: el número no quedó reservado';
  end if;

  -- Con show_buyer_names = false el nombre no debe salir en la cartilla.
  update public.raffles set show_buyer_names = false where id = v_raffle;
  select pb.numbers into v_board from public.public_raffle_board pb where pb.id = v_raffle;
  if v_board -> 0 ->> 'buyer_name' is not null then
    raise exception 'FALLO 4: la cartilla mostró el nombre con show_buyer_names = false';
  end if;

  begin
    perform public.create_reservation(
      'Otra clienta', '59170000006',
      jsonb_build_array(jsonb_build_object('raffle_number_id', v_number)),
      'catalog'
    );
    raise exception 'FALLO 4: se permitió tomar dos veces el mismo número';
  exception
    when others then
      if sqlerrm like 'FALLO 4:%' then raise; end if;
  end;

  perform public.cancel_reservation(v_res, 'Fin de prueba 4');

  if (select rn.status from public.raffle_numbers rn where rn.id = v_number) <> 'available' then
    raise exception 'FALLO 4: el número no se liberó al cancelar';
  end if;

  raise notice 'OK 4: número único, nombre oculto y liberado al cancelar';
end $$;

-- ---------- 5) Confirmar pago y entregar son acciones separadas ----------
do $$
declare
  v_product uuid;
  v_res uuid;
  v_status public.reservation_status;
begin
  select p.id into v_product from public.products p where p.slug = 'labial-mate-rosa';

  select f.out_reservation_id into v_res
  from public.create_reservation(
    'Clienta de prueba', '59170000007',
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 1)),
    'catalog'
  ) f;

  if (select r.status from public.reservations r where r.id = v_res) <> 'pending_payment' then
    raise exception 'FALLO 5: la reserva pública no nació en pending_payment';
  end if;

  perform public.confirm_payment(v_res);
  select r.status into v_status from public.reservations r where r.id = v_res;
  if v_status <> 'confirmed' then
    raise exception 'FALLO 5: no quedó confirmada';
  end if;

  perform public.mark_delivered(v_res);
  select r.status into v_status from public.reservations r where r.id = v_res;
  if v_status <> 'delivered' then
    raise exception 'FALLO 5: no quedó entregada';
  end if;

  begin
    perform public.cancel_reservation(v_res, 'No debería');
    raise exception 'FALLO 5: se canceló una reserva entregada';
  exception
    when others then
      if sqlerrm like 'FALLO 5:%' then raise; end if;
  end;

  raise notice 'OK 5: confirmar y entregar funcionan por separado';
end $$;

-- ---------- 6) Vencimiento por reservation_ttl_minutes ----------
do $$
declare
  v_product uuid;
  v_stock integer;
  v_res uuid;
  v_expired integer;
begin
  select p.id, p.stock into v_product, v_stock
  from public.products p where p.slug = 'mascarilla-capilar-keratina';

  select f.out_reservation_id into v_res
  from public.create_reservation(
    'Clienta de prueba', '59170000008',
    jsonb_build_array(jsonb_build_object('product_id', v_product, 'quantity', 1)),
    'catalog'
  ) f;

  update public.reservations r
  set expires_at = now() - interval '1 minute'
  where r.id = v_res;

  select public.expire_reservations() into v_expired;

  if v_expired < 1 then
    raise exception 'FALLO 6: no se venció ninguna reserva';
  end if;
  if (select r.status from public.reservations r where r.id = v_res) <> 'cancelled' then
    raise exception 'FALLO 6: la reserva vencida no quedó cancelada';
  end if;
  if (select p.stock from public.products p where p.id = v_product) <> v_stock then
    raise exception 'FALLO 6: el stock no se repuso al vencer';
  end if;

  raise notice 'OK 6: vencimiento por TTL y reposición de stock';
end $$;

rollback;
