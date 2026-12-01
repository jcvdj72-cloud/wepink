-- ============================================================
-- WePink — Dar acceso a "Mi tienda"
-- 1) Crea la cuenta en Supabase → Authentication → Users → Add user
--    (correo + clave, con "Auto Confirm User" activado).
-- 2) Cambia el correo de abajo y ejecuta este archivo.
-- ============================================================

insert into public.admin_users (user_id, email, display_name)
select u.id, u.email, 'WePink'
from auth.users u
where lower(u.email) = lower('cami@gmail.com')
on conflict (user_id) do update
set email = excluded.email,
    display_name = excluded.display_name;

-- Debe devolver 1 fila:
select au.user_id, au.email, au.display_name
from public.admin_users au;
