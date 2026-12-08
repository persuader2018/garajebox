-- ==============================================================================
-- GarajeBox — Esquema completo de Supabase (Postgres + RLS + Storage)
-- Ejecuta este archivo en el SQL Editor de tu nuevo proyecto de Supabase.
-- ==============================================================================

-- 1. Datos sincronizados del garaje de cada usuario
create table if not exists public.garaje_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.garaje_user_data enable row level security;

create policy "Usuarios leen sus propios datos"
  on public.garaje_user_data for select
  using (auth.uid() = user_id);

create policy "Usuarios insertan sus propios datos"
  on public.garaje_user_data for insert
  with check (auth.uid() = user_id);

create policy "Usuarios actualizan sus propios datos"
  on public.garaje_user_data for update
  using (auth.uid() = user_id);

create policy "Usuarios borran sus propios datos"
  on public.garaje_user_data for delete
  using (auth.uid() = user_id);

-- 2. Suscripciones GarajeBox PRO (Stripe: 3 meses gratis, luego 2,99 €/mes)
create table if not exists public.garaje_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  stripe_customer_id text,
  stripe_subscription_id text,
  status text not null default 'inactive',
  trial_end timestamptz,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.garaje_subscriptions enable row level security;

create policy "Usuarios leen su propia suscripcion"
  on public.garaje_subscriptions for select
  using (auth.uid() = user_id);

-- 3. Pasaportes compartibles públicamente mediante enlace o QR (/p/[token])
create table if not exists public.garaje_shared_passports (
  token text primary key,
  user_id uuid references auth.users(id) on delete set null,
  vehicle_title text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.garaje_shared_passports enable row level security;

create policy "Lectura publica de pasaportes compartidos"
  on public.garaje_shared_passports for select
  using (true);

create policy "Usuarios autenticados crean pasaportes"
  on public.garaje_shared_passports for insert
  with check (auth.uid() = user_id or user_id is null);

create policy "Dueno elimina su pasaporte compartido"
  on public.garaje_shared_passports for delete
  using (auth.uid() = user_id);

-- 4. Bucket de almacenamiento para facturas, pólizas y fotos de vehículos/daños
insert into storage.buckets (id, name, public)
values ('garaje-files', 'garaje-files', false)
on conflict (id) do nothing;

create policy "Usuarios suben sus propios archivos"
  on storage.objects for insert
  with check (
    bucket_id = 'garaje-files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Usuarios ven sus propios archivos"
  on storage.objects for select
  using (
    bucket_id = 'garaje-files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Usuarios borran sus propios archivos"
  on storage.objects for delete
  using (
    bucket_id = 'garaje-files'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
