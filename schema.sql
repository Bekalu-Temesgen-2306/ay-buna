-- Ay Buna (አይ ቡና) — Operational Platform Schema v2 (PostgreSQL)
-- Safe to run on a fresh database. Keeps order_items snapshots and separates
-- order_status from payment_status.

create extension if not exists pgcrypto;

-- 1. Staff & owner accounts (no public admin registration)
create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  name          text not null,
  password_hash text not null,
  role          text not null check (role in ('owner', 'manager', 'cashier', 'barista')),
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- 2. Menu products (archive rather than hard-delete when used in orders)
create table if not exists products (
  id            text primary key,
  name          text not null,
  amharic       text not null,
  category      text not null default 'Coffee',
  tagline       text not null default '',
  description   text not null default '',
  image_url     text not null,
  base_price    integer not null check (base_price > 0), -- ETB
  prep_minutes  integer not null default 6,
  intensity     smallint not null default 3 check (intensity between 1 and 5),
  caffeine_mg   integer not null default 80,
  available     boolean not null default true,
  featured      boolean not null default false,
  archived      boolean not null default false,
  sort_order    integer not null default 0,
  has_size      boolean not null default false,
  has_shots     boolean not null default false,
  has_milk      boolean not null default false,
  has_temp      boolean not null default false,
  has_ice       boolean not null default false,
  is_traditional boolean not null default false,
  notes         jsonb not null default '[]'::jsonb,
  stats         jsonb not null default '{}'::jsonb,
  updated_at    timestamptz not null default now()
);

-- 3. Ethiopian coffee origins
create table if not exists origins (
  id            text primary key,
  name          text not null,
  amharic       text not null,
  region        text not null,
  altitude      text not null,
  process       text not null,
  tasting       text not null,
  price_delta   integer not null default 0,
  available     boolean not null default true,
  available_for jsonb not null default '[]'::jsonb,
  mood_color    text not null default 'rgba(232,138,64,0.16)',
  stats         jsonb not null default '{}'::jsonb
);

-- 4. Modifiers (price deltas & rules editable by admin)
create table if not exists modifiers (
  id            text primary key,
  group_name    text not null,
  label         text not null,
  amharic       text not null default '',
  meaning       text not null default '',
  price_delta   integer not null default 0,
  enabled       boolean not null default true,
  only_traditional boolean not null default false
);

-- 5. Orders (order_status kept strictly separate from payment_status)
create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  code             text unique not null,
  customer_name    text not null default 'Guest',
  customer_phone   text not null default '',
  pickup_note      text not null default '',
  order_status     text not null default 'new'
                     check (order_status in ('new', 'accepted', 'preparing', 'ready', 'completed', 'rejected', 'cancelled')),
  payment_method   text not null default 'cash'
                     check (payment_method in ('cash', 'telebirr')),
  payment_status   text not null default 'cash_due'
                     check (payment_status in ('unpaid', 'pending', 'cash_due', 'paid', 'failed', 'refunded')),
  subtotal         integer not null check (subtotal > 0),
  total            integer not null check (total > 0), -- ETB
  rejection_reason text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- 6. Order items with immutable name & price snapshots
create table if not exists order_items (
  id                    uuid primary key default gen_random_uuid(),
  order_id              uuid not null references orders(id) on delete cascade,
  product_id            text not null,
  product_name_snapshot text not null,
  unit_price_snapshot   integer not null,
  quantity              integer not null check (quantity > 0),
  line_total            integer not null check (line_total > 0),
  customizations_json   jsonb not null default '{}'::jsonb
);

-- 7. Payment transactions (separate from orders for retries & webhook audit)
create table if not exists payments (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  provider    text not null, -- 'cash' | 'chapa_telebirr'
  tx_ref      text unique not null,
  amount      integer not null,
  currency    text not null default 'ETB',
  status      text not null check (status in ('pending', 'cash_due', 'paid', 'failed', 'refunded')),
  verified_at timestamptz,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- 8. Business settings (single branch initially)
create table if not exists settings (
  id                  integer primary key default 1 check (id = 1),
  shop_name           text not null default 'Ay Buna Roastery',
  address             text not null default 'Bole Medhanialem, Addis Ababa',
  phone               text not null default '+251 911 000 000',
  open_time           text not null default '07:00',
  close_time          text not null default '20:00',
  is_accepting_orders boolean not null default true,
  pause_message       text not null default 'We are briefly pausing online orders. Please visit us at the counter.',
  cash_enabled        boolean not null default true,
  telebirr_enabled    boolean not null default true,
  updated_at          timestamptz not null default now()
);

-- 9. Administrative audit trail
create table if not exists audit_logs (
  id           uuid primary key default gen_random_uuid(),
  actor_email  text not null,
  actor_role   text not null,
  action       text not null,
  entity       text not null,
  entity_id    text not null,
  details_json jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
