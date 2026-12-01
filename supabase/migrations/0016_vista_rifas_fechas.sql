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