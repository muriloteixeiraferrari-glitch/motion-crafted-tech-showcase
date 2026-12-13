create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  postal_code text not null default '',
  street text not null default '',
  street_number text not null default '',
  complement text not null default '',
  neighborhood text not null default '',
  city text not null default '',
  state text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
alter table public.profiles enable row level security;
create policy "Own profile read" on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "Own profile update" on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.handle_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100))
  on conflict do nothing;
  return new;
end; $$;
revoke execute on function public.handle_new_profile() from public, anon, authenticated;
create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute function public.handle_new_profile();

alter table public.orders add column user_id uuid;
create index orders_user_id_created_idx on public.orders (user_id, created_at desc);