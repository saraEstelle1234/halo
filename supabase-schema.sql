-- ============================================================
-- HALO Estilistas — Tablas en Supabase (3 Sucursales)
-- Pegá este código completo en: Supabase -> SQL Editor -> Run
-- ============================================================

create table if not exists public.halo_bookings (
  id text primary key,
  branch_id text not null default 'jockey',
  date text not null,
  time text not null,
  service_id text not null,
  sector text not null default 'color',
  add_xplex boolean not null default false,
  total_amount numeric not null default 0,
  deposit_amount numeric not null default 0,
  deposit_paid boolean not null default false,
  client_name text not null,
  client_phone text not null,
  notes text default '',
  status text not null default 'pendiente_seña',
  professional text not null default 'Cualquiera disponible',
  source text not null default 'web',
  payment_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.halo_blocks (
  id text primary key,
  branch_id text not null default 'ALL',
  date text not null,
  time text not null default 'ALL',
  sector text not null default 'ALL',
  reason text default 'Agenda cerrada',
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas por fecha y sucursal
create index if not exists idx_halo_bookings_date on public.halo_bookings (date);
create index if not exists idx_halo_bookings_branch on public.halo_bookings (branch_id);
create index if not exists idx_halo_blocks_date on public.halo_blocks (date);

-- RLS habilitado + permisos explícitos para service_role (usado por Vercel API)
alter table public.halo_bookings enable row level security;
alter table public.halo_blocks enable row level security;

grant all on table public.halo_bookings to service_role;
grant all on table public.halo_blocks to service_role;
