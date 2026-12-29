-- Marijuana Packaging Master — Supabase Postgres & Storage Schema
-- Run this SQL inside your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Products Table
create table if not exists public.products (
  id text primary key,
  category text not null check (category in ('retail-rigid', 'cr')),
  category_label text not null,
  cad_template text not null default 'folding-carton',
  sku text not null,
  name text not null,
  short_name text not null,
  mechanism_tag text not null default '',
  astm_class text not null default '',
  cfr_standard text not null default '',
  iso_standard text not null default '',
  ideal_for text not null default '',
  summary text not null default '',
  board_spec text not null default '',
  barrier_spec text not null default '',
  otr_value text not null default '',
  wvtr_value text not null default '',
  tolerance text not null default '±0.15 mm',
  unit_weight_grams integer not null default 24,
  units_per_pallet integer not null default 20000,
  flat_shipped boolean not null default true,
  moq integer not null default 1000,
  lead_time_days text not null default '12-16 business days',
  price_range_usd jsonb not null default '[0.25, 0.75]'::jsonb,
  image_url text not null default '/media/product-folding-carton.jpg',
  demo_video_url text not null default '/media/demo-folding-carton.mp4',
  demo_duration_label text not null default '10s Craft Demo',
  card_highlights jsonb not null default '[]'::jsonb,
  default_dims jsonb not null default '{"widthOrDia": 42, "depth": 22, "height": 112}'::jsonb,
  dim_constraints jsonb not null default '{}'::jsonb,
  hotspots jsonb not null default '[]'::jsonb,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  internal_name_zh text not null default '',
  internal_notes_zh text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Customer Inquiries Table
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  inquiry_code text not null unique,
  source text not null default 'conversion_drawer',
  status text not null default 'new' check (status in ('new', 'quoted', 'sample_sent', 'won', 'archived')),
  persona text not null default 'brand',
  structure_id text not null,
  sku text not null,
  product_name text not null,
  dimensions_label text not null,
  dimensions_json jsonb not null default '{}'::jsonb,
  board_stock text not null,
  barrier_type text not null,
  quantity integer not null default 10000,
  estimated_unit_price numeric(10, 4) not null default 0,
  tooling_fee numeric(10, 2) not null default 0,
  tier_label text not null default '',
  include_dieline_bundle boolean not null default true,
  include_sample_kit boolean not null default false,
  nda_executed boolean not null default false,
  roi_snapshot jsonb,
  contact_name text not null,
  company_name text not null default '',
  email text not null,
  phone text not null default '',
  shipping_city text not null default '',
  notes text not null default '',
  admin_notes text not null default '',
  email_status text not null default 'simulated_local',
  email_provider_id text,
  email_error text,
  email_preview_html text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SEO Blog Articles Table
create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_image_url text not null default '/media/factory-printing.jpg',
  category text not null default 'Engineering & Finishes',
  tags jsonb not null default '[]'::jsonb,
  author text not null default 'MPM Engineering Desk',
  read_time_minutes integer not null default 5,
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'published' check (status in ('draft', 'published')),
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.products enable row level security;
alter table public.inquiries enable row level security;
alter table public.blog_posts enable row level security;

-- Public Read Policies
drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  using (is_active = true);

drop policy if exists "Public can read published blog posts" on public.blog_posts;
create policy "Public can read published blog posts"
  on public.blog_posts for select
  using (status = 'published');

drop policy if exists "Public can submit inquiries" on public.inquiries;
create policy "Public can submit inquiries"
  on public.inquiries for insert
  with check (true);

-- Authenticated Admin Policies
drop policy if exists "Authenticated admin full products" on public.products;
create policy "Authenticated admin full products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin full inquiries" on public.inquiries;
create policy "Authenticated admin full inquiries"
  on public.inquiries for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin full blog posts" on public.blog_posts;
create policy "Authenticated admin full blog posts"
  on public.blog_posts for all
  to authenticated
  using (true)
  with check (true);

-- Storage Bucket for Uploaded Product Photos & Videos
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "Public media read" on storage.objects;
create policy "Public media read"
  on storage.objects for select
  using (bucket_id = 'media');

drop policy if exists "Authenticated media insert" on storage.objects;
create policy "Authenticated media insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'media');

drop policy if exists "Authenticated media update" on storage.objects;
create policy "Authenticated media update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'media');

drop policy if exists "Authenticated media delete" on storage.objects;
create policy "Authenticated media delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'media');

-- 4. Site Settings Table (Hero, Factory Tour Gallery, Global Contact & FAQs)
create table if not exists public.site_settings (
  id text primary key default 'default',
  hero jsonb not null default '{}'::jsonb,
  contact jsonb not null default '{}'::jsonb,
  factory_tour jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select
  using (true);

drop policy if exists "Authenticated admin full site settings" on public.site_settings;
create policy "Authenticated admin full site settings"
  on public.site_settings for all
  to authenticated
  using (true)
  with check (true);

-- 5. CAD Dieline Templates Table
create table if not exists public.cad_templates (
  id text primary key,
  code text not null default '',
  internal_name_zh text not null default '',
  name_en text not null,
  category_label text not null default '',
  steps_summary_en text not null default '',
  svg_renderer_key text not null default 'folding-carton',
  preview_image_url text not null default '',
  dieline_file_url text not null default '',
  dieline_file_name text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cad_templates enable row level security;

drop policy if exists "Public can read active cad templates" on public.cad_templates;
create policy "Public can read active cad templates"
  on public.cad_templates for select
  using (is_active = true);

drop policy if exists "Authenticated admin full cad templates" on public.cad_templates;
create policy "Authenticated admin full cad templates"
  on public.cad_templates for all
  to authenticated
  using (true)
  with check (true);

-- 6. Unified Soft-Delete Trash Items Table
create table if not exists public.trash_items (
  id text primary key,
  entity_type text not null,
  entity_id text not null,
  title_en text not null default '',
  title_zh text not null default '',
  subtitle text not null default '',
  preview_url text not null default '',
  media_kind text,
  media_source text,
  size_bytes bigint,
  payload jsonb not null default '{}'::jsonb,
  deleted_at timestamptz not null default now()
);

alter table public.trash_items enable row level security;

drop policy if exists "Authenticated admin full trash items" on public.trash_items;
create policy "Authenticated admin full trash items"
  on public.trash_items for all
  to authenticated
  using (true)
  with check (true);

-- 7. Multi-User RBAC & Module Permissions Table
create table if not exists public.admin_users (
  id text primary key,
  name text not null,
  username text not null unique,
  email text,
  password_hash text not null default '',
  role text not null default 'sales_rep',
  permissions jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_users alter column email drop not null;
alter table public.admin_users drop constraint if exists admin_users_email_key;
create unique index if not exists admin_users_email_unique_nonempty
  on public.admin_users (lower(email))
  where email is not null and email <> '';

alter table public.admin_users enable row level security;

drop policy if exists "Authenticated admin full users" on public.admin_users;
create policy "Authenticated admin full users"
  on public.admin_users for all
  to authenticated
  using (true)
  with check (true);

-- 8. Operator Audit Logs Table
create table if not exists public.audit_logs (
  id text primary key,
  actor_id text not null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  target text not null default '',
  at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;

drop policy if exists "Authenticated admin full audit logs" on public.audit_logs;
create policy "Authenticated admin full audit logs"
  on public.audit_logs for all
  to authenticated
  using (true)
  with check (true);

alter table public.inquiries add column if not exists last_updated_by text default '';
alter table public.inquiries add column if not exists follow_up_log jsonb default '[]'::jsonb;
alter table public.inquiries add column if not exists artwork_image_url text default '';
alter table public.inquiries add column if not exists artwork_file_name text default '';
alter table public.inquiries add column if not exists mockup_snapshot_url text default '';
alter table public.inquiries add column if not exists mockup_3d_spec jsonb default null;

alter table public.cad_templates add column if not exists algorithm_key text default 'folding_tuck_end';
alter table public.cad_templates add column if not exists dimensions jsonb default '{}'::jsonb;
alter table public.cad_templates add column if not exists custom_svg_template text default '';

-- 9. Encrypted System & AI API Settings Table (Super Admin Only)
create table if not exists public.system_api_settings (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.system_api_settings enable row level security;

drop policy if exists "Authenticated admin full system api settings" on public.system_api_settings;
create policy "Authenticated admin full system api settings"
  on public.system_api_settings for all
  to authenticated
  using (true)
  with check (true);
