-- WingsForShare 3D Packaging Studio — Cloud Client Data Vault Schema
-- Run once inside Supabase Dashboard -> SQL Editor -> New Query.
-- Uses Row Level Security (RLS): browser clients cannot read other users' rows;
-- server-side API routes use SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists "pgcrypto";

create table if not exists public.wfs_profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  company text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wfs_saved_designs (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  title text not null,
  pack_format text not null default 'stand-up-pouch',
  width_mm integer not null default 160,
  height_mm integer not null default 230,
  depth_mm integer not null default 80,
  label_lang text not null default 'en',
  layered_doc jsonb not null,
  preview_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wfs_saved_designs_email
  on public.wfs_saved_designs (lower(user_email), updated_at desc);

create table if not exists public.wfs_orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  user_email text not null,
  customer_name text not null default '',
  tier text not null check (tier in ('front99', 'full499', 'combo799', 'agency')),
  amount_inr integer not null check (amount_inr >= 0),
  payment_method text not null default 'upi',
  utr text not null default '',
  status text not null default 'pending' check (status in ('pending', 'verified', 'refunded', 'cancelled')),
  unlock_token text,
  commercial_license_issued_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wfs_orders_email
  on public.wfs_orders (lower(user_email), created_at desc);

create table if not exists public.wfs_admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  target_ref text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.wfs_profiles enable row level security;
alter table public.wfs_saved_designs enable row level security;
alter table public.wfs_orders enable row level security;
alter table public.wfs_admin_audit_logs enable row level security;

-- Strict default: deny anon/public browser access directly.
-- Server routes authenticated by ADMIN_SECRET or verified sessions write via service_role.
revoke all on public.wfs_profiles from anon, authenticated;
revoke all on public.wfs_saved_designs from anon, authenticated;
revoke all on public.wfs_orders from anon, authenticated;
revoke all on public.wfs_admin_audit_logs from anon, authenticated;
