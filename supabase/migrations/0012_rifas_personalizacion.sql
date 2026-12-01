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