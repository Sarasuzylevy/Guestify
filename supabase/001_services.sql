-- Guestify : official wedding services list (User Story #45)
-- Read-only for the app: everyone can read, nobody can write through the API.
-- Safe to run several times.

create table if not exists public.services (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.services enable row level security;

grant select on public.services to anon, authenticated;
revoke insert, update, delete on public.services from anon, authenticated;

drop policy if exists "services_read_all" on public.services;
create policy "services_read_all" on public.services
  for select to anon, authenticated
  using (true);

insert into public.services (name, sort_order) values
  ('Wedding Venue',          1),
  ('Catering',               2),
  ('Photography',            3),
  ('Videography',            4),
  ('DJ & Music',             5),
  ('Flowers & Decoration',   6),
  ('Wedding Dress',          7),
  ('Hair & Makeup',          8),
  ('Invitations',            9),
  ('Wedding Cake',          10)
on conflict (name) do nothing;

-- Rollback:
-- drop table if exists public.services;
