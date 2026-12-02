-- NileCart Electronics Store — Supabase PostgreSQL Schema & RLS Policies
-- Run this in your Supabase SQL Editor when connecting a live Supabase project.

create extension if not exists "pgcrypto";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  governorate text not null default 'Cairo',
  address text not null default '',
  push_enabled boolean not null default true,
  email_verified_2fa boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Categories
create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  image text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Brands
create table if not exists public.brands (
  id text primary key,
  name text not null,
  slug text not null unique
);

-- 4. Sellers
create table if not exists public.sellers (
  id text primary key,
  display_name text not null,
  is_demo_seller boolean not null default true
);

-- 5. Products
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  title text not null,
  brand_id text not null references public.brands(id) on update cascade,
  category_id text not null references public.categories(id) on update cascade,
  seller_id text not null references public.sellers(id) on update cascade,
  price integer not null check (price > 0),
  old_price integer check (old_price is null or old_price > price),
  currency text not null default 'EGP',
  rating numeric(3,2) check (rating is null or (rating >= 0 and rating <= 5)),
  review_count integer check (review_count is null or review_count >= 0),
  image text not null,
  gallery jsonb not null default '[]'::jsonb,
  short_description text not null default '',
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  specifications jsonb not null default '{}'::jsonb,
  keywords jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  badge text check (badge is null or badge in ('deal', 'new', 'bestseller')),
  stock_count integer not null default 15 check (stock_count >= 0),
  stock_status text not null default 'in-stock' check (stock_status in ('in-stock', 'out-of-stock')),
  delivery_label text default 'Illustrative delivery estimate',
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_brand on public.products(brand_id);
create index if not exists idx_products_featured on public.products(is_featured);

-- 6. Favorites (Wishlist)
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 7. Orders
create table if not exists public.orders (
  id text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  governorate text not null,
  address text not null,
  building text not null default '',
  delivery_option text not null default 'standard',
  payment_method text not null default 'cod',
  subtotal integer not null check (subtotal >= 0),
  shipping_fee integer not null check (shipping_fee >= 0),
  total integer not null check (total >= 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled')),
  tracking_code text not null default '',
  status_note text not null default '',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);

-- 8. Order Push Notifications
create table if not exists public.notifications (
  id text primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  order_id text references public.orders(id) on delete cascade,
  title text not null,
  message text not null,
  status text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id);

-- 9. Trigger: Automatically create profile on new auth user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    case when coalesce(new.raw_user_meta_data->>'role', 'customer') = 'admin' then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 10. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.brands enable row level security;
alter table public.sellers enable row level security;
alter table public.products enable row level security;
alter table public.favorites enable row level security;
alter table public.orders enable row level security;
alter table public.notifications enable row level security;

-- Helper to check admin role
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Catalog tables: public read, admin write
create policy "Public read categories" on public.categories for select using (true);
create policy "Admin write categories" on public.categories for all using (public.is_admin());

create policy "Public read brands" on public.brands for select using (true);
create policy "Admin write brands" on public.brands for all using (public.is_admin());

create policy "Public read sellers" on public.sellers for select using (true);
create policy "Admin write sellers" on public.sellers for all using (public.is_admin());

create policy "Public read products" on public.products for select using (true);
create policy "Admin write products" on public.products for all using (public.is_admin());

-- Profiles: own read/update, admin read all
create policy "Read own profile" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "Update own profile" on public.profiles for update using (auth.uid() = id);

-- Favorites: own read/write
create policy "Manage own favorites" on public.favorites for all using (auth.uid() = user_id);

-- Orders: own read/insert, admin read/update all
create policy "Read own or admin orders" on public.orders for select using (auth.uid() = user_id or public.is_admin());
create policy "Insert order" on public.orders for insert with check (auth.uid() = user_id or user_id is null);
create policy "Admin update orders" on public.orders for update using (public.is_admin());

-- Notifications: own read/update, admin insert
create policy "Read own notifications" on public.notifications for select using (auth.uid() = user_id or public.is_admin());
create policy "Update own notifications" on public.notifications for update using (auth.uid() = user_id);
create policy "Admin insert notifications" on public.notifications for insert with check (public.is_admin() or auth.uid() = user_id);

-- 11. Storage Bucket for device-uploaded product & category images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read product images" on storage.objects
  for select using (bucket_id = 'product-images');

create policy "Admin upload product images" on storage.objects
  for insert with check (bucket_id = 'product-images' and public.is_admin());

-- 12. Enable Realtime for live orders & push notifications
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.notifications;
