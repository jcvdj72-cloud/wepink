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
