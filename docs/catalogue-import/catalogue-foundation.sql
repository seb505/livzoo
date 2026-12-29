-- LIVZOO catalogue foundation
-- Private staging only: no public client access is granted by this migration.

create table if not exists public.catalog_products (
  id uuid primary key default gen_random_uuid(),
  gtin text,
  canonical_name text not null,
  brand text,
  net_quantity numeric(12,3),
  quantity_unit text,
  category_path text,
  description text,
  image_url text,
  image_license text,
  image_attribution text,
  image_rights_reference text,
  dataset_key text not null default 'livzoo',
  review_status text not null default 'draft'
    check (review_status in ('draft','needs_review','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint catalog_products_gtin_format check (gtin is null or gtin ~ '^[0-9]{8,14}$'),
  constraint catalog_products_quantity_positive check (net_quantity is null or net_quantity > 0)
);
create unique index if not exists catalog_products_gtin_dataset_uidx
  on public.catalog_products (dataset_key, gtin) where gtin is not null;
create index if not exists catalog_products_name_idx
  on public.catalog_products (lower(canonical_name));

create table if not exists public.catalog_product_sources (
  id uuid primary key default gen_random_uuid(),
  catalog_product_id uuid not null references public.catalog_products(id) on delete cascade,
  source_name text not null,
  source_type text not null check (source_type in ('open_database','manufacturer','retailer_authorized','manual','other')),
  source_record_id text,
  source_url text,
  dataset_license text,
  attribution_text text,
  source_checked_at timestamptz,
  raw_record jsonb,
  created_at timestamptz not null default now()
);
create index if not exists catalog_product_sources_product_idx on public.catalog_product_sources(catalog_product_id);
create index if not exists catalog_product_sources_source_record_idx on public.catalog_product_sources(source_name, source_record_id);

create table if not exists public.catalog_retail_locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  postal_code text,
  city text,
  country_code char(2) not null default 'FR',
  location_type text not null default 'physical_store',
  source_url text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','verified','closed','rejected')),
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists catalog_retail_locations_city_idx on public.catalog_retail_locations(city, postal_code);

create table if not exists public.catalog_offers (
  id uuid primary key default gen_random_uuid(),
  catalog_product_id uuid not null references public.catalog_products(id) on delete restrict,
  retail_location_id uuid not null references public.catalog_retail_locations(id) on delete restrict,
  price_cents integer not null check (price_cents >= 0),
  currency char(3) not null default 'EUR',
  price_type text not null check (price_type in ('in_store','drive','online','promotion','observed')),
  valid_from timestamptz,
  valid_until timestamptz,
  price_checked_at timestamptz not null,
  stock_status text not null default 'unknown'
    check (stock_status in ('unknown','in_stock','out_of_stock','limited')),
  stock_checked_at timestamptz,
  evidence_url text,
  evidence_type text,
  source_name text not null,
  source_license text,
  review_status text not null default 'needs_review'
    check (review_status in ('needs_review','verified','expired','rejected')),
  created_at timestamptz not null default now(),
  constraint catalog_offers_validity_check check (valid_until is null or valid_from is null or valid_until >= valid_from)
);
create index if not exists catalog_offers_product_location_idx on public.catalog_offers(catalog_product_id, retail_location_id);
create index if not exists catalog_offers_freshness_idx on public.catalog_offers(review_status, price_checked_at desc);

alter table public.catalog_products enable row level security;
alter table public.catalog_product_sources enable row level security;
alter table public.catalog_retail_locations enable row level security;
alter table public.catalog_offers enable row level security;

revoke all on public.catalog_products from anon, authenticated, public;
revoke all on public.catalog_product_sources from anon, authenticated, public;
revoke all on public.catalog_retail_locations from anon, authenticated, public;
revoke all on public.catalog_offers from anon, authenticated, public;

-- General-purpose browse taxonomy.
create table if not exists public.catalog_categories (
  category_id text primary key,
  parent_id text references public.catalog_categories(category_id),
  label_fr text not null,
  slug text not null unique,
  scope text not null default 'all',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.catalog_categories enable row level security;
revoke all on public.catalog_categories from anon, authenticated, public;

-- Additional import metadata and idempotent source identity.
alter table public.catalog_products add column if not exists quantity_label text;
drop index if exists public.catalog_products_gtin_dataset_uidx;
create unique index if not exists catalog_products_gtin_dataset_uidx
  on public.catalog_products(dataset_key, gtin);
create unique index if not exists catalog_product_sources_source_identity_uidx
  on public.catalog_product_sources(catalog_product_id, source_name, source_record_id);
