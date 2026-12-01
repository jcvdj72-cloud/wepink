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
