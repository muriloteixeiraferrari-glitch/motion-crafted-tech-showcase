create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('percent','fixed')),
  value integer not null check (value > 0),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
comment on column public.coupons.value is 'percent: 1-100; fixed: cents';
alter table public.coupons enable row level security;
alter table public.orders add column coupon_code text;
alter table public.orders add column discount_cents integer not null default 0;