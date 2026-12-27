-- Lineup: logins, profiles and events. Paste all of this into Supabase > SQL Editor and press Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'rep' check (role in ('athlete','rep','brand','dealer')),
  name text not null check (char_length(name) between 1 and 60),
  org text check (char_length(org) <= 60),
  region text,
  inds text[] not null default '{}',
  sports text[] not null default '{}',
  coord boolean not null default false,
  bio text check (char_length(bio) <= 600),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  ind text not null check (ind in ('wake','bike','snow','surf','skate','kite')),
  name text not null check (char_length(name) between 1 and 90),
  type text not null,
  sport text,
  start_date date not null,
  end_date date not null,
  city text, state text, country text, region text,
  org text,
  link text check (link is null or link like 'https://%'),
  stream_url text check (stream_url is null or stream_url like 'https://%'),
  notes text check (char_length(notes) <= 600),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

alter table public.profiles enable row level security;
alter table public.events enable row level security;

-- Anyone, signed in or not, can see profiles and events
create policy "public read profiles" on public.profiles for select using (true);
create policy "public read events" on public.events for select using (true);

-- People manage only their own profile
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Reps, brands and dealers (or event coordinators) add events only for industries they registered for.
-- Only event coordinators can attach a stream link.
create policy "own events insert" on public.events for insert to authenticated with check (
  owner = auth.uid() and exists (
    select 1 from public.profiles p where p.id = auth.uid()
      and ind = any(p.inds)
      and (p.role in ('rep','brand','dealer') or p.coord)
      and (stream_url is null or p.coord)));
create policy "own events update" on public.events for update to authenticated using (owner = auth.uid()) with check (
  owner = auth.uid() and exists (
    select 1 from public.profiles p where p.id = auth.uid()
      and ind = any(p.inds)
      and (p.role in ('rep','brand','dealer') or p.coord)
      and (stream_url is null or p.coord)));
create policy "own events delete" on public.events for delete to authenticated using (owner = auth.uid());

-- Let the website read and write through the security rules above
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.events to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.events to authenticated;
