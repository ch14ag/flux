create table if not exists public.flux_rooms(id text primary key, data jsonb not null);
alter table public.flux_rooms enable row level security;
revoke all on public.flux_rooms from anon, authenticated;
grant all on public.flux_rooms to service_role;
insert into storage.buckets(id,name,public) values('flux','flux',false) on conflict(id) do nothing;
