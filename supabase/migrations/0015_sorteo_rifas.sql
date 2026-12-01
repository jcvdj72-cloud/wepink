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