-- Oyon Pharmacy: run in Supabase SQL Editor as project owner.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 email text,
 role text not null default 'staff' check (role in ('owner','staff')),
 created_at timestamptz not null default now()
);
create table if not exists public.medicines (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 generic_name text,
 category text,
 batch_no text,
 expiry_date date,
 purchase_price numeric(12,2) not null default 0 check (purchase_price>=0),
 sale_price numeric(12,2) not null default 0 check (sale_price>=0),
 stock integer not null default 0 check (stock>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.sales (
 id uuid primary key default gen_random_uuid(),
 total_amount numeric(12,2) not null default 0 check (total_amount>=0),
 created_by uuid references public.profiles(id),
 created_at timestamptz not null default now()
);
create table if not exists public.sale_items (
 id uuid primary key default gen_random_uuid(),
 sale_id uuid not null references public.sales(id) on delete cascade,
 medicine_id uuid references public.medicines(id),
 medicine_name text not null,
 quantity integer not null check(quantity>0),
 unit_price numeric(12,2) not null check(unit_price>=0),
 line_total numeric(12,2) not null check(line_total>=0)
);
create or replace function public.current_user_role() returns text language sql stable security definer set search_path=public as $$
 select role from public.profiles where id=auth.uid()
$$;
alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
drop policy if exists "profiles read authenticated" on public.profiles;
create policy "profiles read authenticated" on public.profiles for select to authenticated using (true);
drop policy if exists "owner manage profiles" on public.profiles;
create policy "owner manage profiles" on public.profiles for all to authenticated using (public.current_user_role()='owner') with check (public.current_user_role()='owner');
drop policy if exists "staff read medicines" on public.medicines;
create policy "staff read medicines" on public.medicines for select to authenticated using (true);
drop policy if exists "owner manage medicines" on public.medicines;
create policy "owner manage medicines" on public.medicines for all to authenticated using (public.current_user_role()='owner') with check (public.current_user_role()='owner');
drop policy if exists "authenticated read sales" on public.sales;
create policy "authenticated read sales" on public.sales for select to authenticated using (true);
drop policy if exists "staff create sales" on public.sales;
create policy "staff create sales" on public.sales for insert to authenticated with check (created_by=auth.uid());
drop policy if exists "authenticated read sale items" on public.sale_items;
create policy "authenticated read sale items" on public.sale_items for select to authenticated using (true);
drop policy if exists "staff create sale items" on public.sale_items;
create policy "staff create sale items" on public.sale_items for insert to authenticated with check (exists(select 1 from public.sales s where s.id=sale_id and s.created_by=auth.uid()));
-- Create profile rows automatically for newly invited/created Auth users. Default role is staff.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,full_name,email,role)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.email,'staff')
 on conflict(id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
