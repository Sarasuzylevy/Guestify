-- Guestify : vendors and the services they offer (User Story #45, Task #109)
-- A vendor must offer at least one service, and only services from the
-- official list (public.services). The rule is enforced here in the database
-- AND in the backend, so it cannot be bypassed by calling the API directly.
-- Safe to run several times.

-- 1. Tables --------------------------------------------------------------

create table if not exists public.vendors (
  id              bigint generated always as identity primary key,
  owner_user_id   text not null unique,          -- users.id of the vendor account
  business_name   text not null check (length(trim(business_name)) between 2 and 100),
  area            text not null check (length(trim(area)) between 2 and 60),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.vendor_services (
  vendor_id   bigint not null references public.vendors(id) on delete cascade,
  service_id  bigint not null references public.services(id),  -- only official services
  primary key (vendor_id, service_id)
);

create index if not exists vendor_services_service_idx
  on public.vendor_services (service_id);   -- fast "vendors for this task" (US #46)

-- 2. Access: everyone can READ, nobody can WRITE directly ------------------

alter table public.vendors         enable row level security;
alter table public.vendor_services enable row level security;

grant  select on public.vendors, public.vendor_services to anon, authenticated;
revoke insert, update, delete on public.vendors, public.vendor_services from anon, authenticated;

drop policy if exists "vendors_read_all" on public.vendors;
create policy "vendors_read_all" on public.vendors
  for select to anon, authenticated using (true);

drop policy if exists "vendor_services_read_all" on public.vendor_services;
create policy "vendor_services_read_all" on public.vendor_services
  for select to anon, authenticated using (true);

-- 3. The only way to write: save_vendor() checks every rule first ---------

create or replace function public.save_vendor(
  p_owner_user_id  text,
  p_business_name  text,
  p_area           text,
  p_service_ids    bigint[]
) returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id     bigint;
  v_unique bigint[];
begin
  -- fail-closed: any missing value is a refusal
  if coalesce(trim(p_owner_user_id), '') = '' then
    raise exception 'owner_user_id is required' using errcode = '22023';
  end if;
  if coalesce(trim(p_business_name), '') = '' or coalesce(trim(p_area), '') = '' then
    raise exception 'business_name and area are required' using errcode = '22023';
  end if;

  select array_agg(distinct s) into v_unique
  from unnest(coalesce(p_service_ids, '{}'::bigint[])) s;

  if v_unique is null or array_length(v_unique, 1) = 0 then
    raise exception 'At least one service is required' using errcode = '22023';
  end if;
  if (select count(*) from public.services where id = any(v_unique)) <> array_length(v_unique, 1) then
    raise exception 'Unknown service: only services from the official list are allowed' using errcode = '22023';
  end if;

  insert into public.vendors (owner_user_id, business_name, area)
  values (trim(p_owner_user_id), trim(p_business_name), trim(p_area))
  on conflict (owner_user_id) do update
    set business_name = excluded.business_name,
        area          = excluded.area,
        updated_at    = now()
  returning id into v_id;

  delete from public.vendor_services where vendor_id = v_id;
  insert into public.vendor_services (vendor_id, service_id)
  select v_id, s from unnest(v_unique) s;

  return v_id;
end;
$$;

-- new functions are executable by PUBLIC by default: close, then open only what the backend needs
revoke execute on function public.save_vendor(text, text, text, bigint[]) from public, anon, authenticated;
grant  execute on function public.save_vendor(text, text, text, bigint[]) to anon, authenticated;

-- Rollback:
-- drop function if exists public.save_vendor(text, text, text, bigint[]);
-- drop table if exists public.vendor_services;
-- drop table if exists public.vendors;
