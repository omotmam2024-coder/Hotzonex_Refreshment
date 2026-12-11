-- Hotzonex Refreshment Centre — database schema
-- Run once on a new Supabase project (SQL editor, or `supabase db push`).

create extension if not exists pgcrypto with schema extensions;

-- ── Stock purchases: one row per batch bought ──────────────────────────────
create table if not exists public.stock_batches (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  date        date,
  capital     numeric not null default 0,      -- money available before buying
  expenses    numeric not null default 0,      -- transport, loading, fees
  items       jsonb  not null default '[]',    -- [{id,name,unitsBought,costPerUnit,piecesPerUnit,pricePerPiece}]
  created_at  timestamptz not null default now()
);

-- ── Daily sales: one row per trading day ───────────────────────────────────
create table if not exists public.daily_sales (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  note        text,
  expenses    numeric not null default 0,
  items       jsonb  not null default '[]',    -- [{id,name,qtySold,sellPrice,costPrice}]
  created_at  timestamptz not null default now()
);

-- ── Credit book: credit given and payments received ────────────────────────
create table if not exists public.credit_entries (
  id          uuid primary key default gen_random_uuid(),
  customer    text not null,
  phone       text,
  date        date not null,
  kind        text not null default 'credit' check (kind in ('credit', 'payment')),
  amount      numeric not null check (amount >= 0),
  note        text,
  items       jsonb  not null default '[]',    -- [{id,name,qty,price}]
  daily_id    uuid references public.daily_sales(id) on delete cascade,  -- set when it came from a day's sales
  created_at  timestamptz not null default now()
);

create index if not exists stock_batches_date_idx  on public.stock_batches (date desc, created_at desc);
create index if not exists daily_sales_date_idx    on public.daily_sales (date desc, created_at desc);
create index if not exists credit_entries_date_idx on public.credit_entries (date desc, created_at desc);
create index if not exists credit_entries_daily_idx on public.credit_entries (daily_id);
create index if not exists credit_entries_customer_idx on public.credit_entries (lower(customer));

-- ── App users: passwords are bcrypt-hashed and never readable by the app ───
create table if not exists public.app_users (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null unique check (email = lower(email)),
  password_hash text not null,
  role        text not null default 'staff' check (role in ('admin', 'manager', 'staff', 'viewer')),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Sign in: returns the user (without the hash) when email + password match an active account.
create or replace function public.app_login(p_email text, p_password text)
returns table (id uuid, name text, email text, role text)
language sql stable security definer set search_path = public, extensions
as $$
  select u.id, u.name, u.email, u.role
  from public.app_users u
  where u.email = lower(trim(p_email))
    and u.active
    and u.password_hash = extensions.crypt(p_password, u.password_hash);
$$;
revoke all on function public.app_login(text, text) from public;
grant execute on function public.app_login(text, text) to anon, authenticated;

-- Add or reset a user from the SQL editor:
--   select public.app_set_user('you@example.com', 'Your Name', 'a-strong-password', 'admin');
create or replace function public.app_set_user(p_email text, p_name text, p_password text, p_role text default 'staff')
returns uuid
language sql volatile security definer set search_path = public, extensions
as $$
  insert into public.app_users (email, name, password_hash, role)
  values (lower(trim(p_email)), p_name, extensions.crypt(p_password, extensions.gen_salt('bf')), p_role)
  on conflict (email) do update
    set name = excluded.name, password_hash = excluded.password_hash, role = excluded.role, active = true
  returning id;
$$;
revoke all on function public.app_set_user(text, text, text, text) from public, anon, authenticated;

-- ── Row level security ─────────────────────────────────────────────────────
-- The app talks to the database with the publishable (anon) key, so the business
-- tables allow anon access. app_users has RLS on and NO policies: only app_login() reads it.
alter table public.stock_batches  enable row level security;
alter table public.daily_sales    enable row level security;
alter table public.credit_entries enable row level security;
alter table public.app_users      enable row level security;

do $$
declare t text;
begin
  foreach t in array array['stock_batches', 'daily_sales', 'credit_entries'] loop
    execute format('drop policy if exists "app full access" on public.%I', t);
    execute format('create policy "app full access" on public.%I for all to anon, authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Explicit API privileges (don't rely on project defaults).
grant select, insert, update, delete on public.stock_batches, public.daily_sales, public.credit_entries to anon, authenticated;
revoke all on public.app_users from anon, authenticated;
