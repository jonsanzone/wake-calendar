-- Lineup: new accounts need a work (industry) email and must be approved by an admin before they can add events.
-- Before running: replace YOUR-EMAIL-HERE (last line) with the email of the account you created in Authentication > Users.

alter table public.profiles add column if not exists approved boolean not null default false;

create table if not exists public.admins (id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated using (id = auth.uid());
grant select on public.admins to authenticated;

-- Members can edit their own profile but never their own "approved" flag
revoke insert, update on public.profiles from authenticated;
grant insert (id, role, name, org, region, inds, sports, coord, bio, updated_at) on public.profiles to authenticated;
grant update (id, role, name, org, region, inds, sports, coord, bio, updated_at) on public.profiles to authenticated;

-- Members must sign up with a work email, not a free one like Gmail (admins are exempt)
create or replace function public.is_free_email(addr text) returns boolean language sql immutable as $$
  select lower(split_part(coalesce(addr,''), '@', 2)) in ('gmail.com','googlemail.com','yahoo.com','yahoo.co.uk','yahoo.com.au','ymail.com','rocketmail.com','hotmail.com','hotmail.co.uk','outlook.com','live.com','msn.com','icloud.com','me.com','mac.com','aol.com','proton.me','protonmail.com','pm.me','gmx.com','gmx.net','mail.com','zoho.com','yandex.com','qq.com','163.com','bigpond.com','optusnet.com.au','comcast.net','att.net','verizon.net','sbcglobal.net','cox.net','charter.net','hey.com','fastmail.com','tutanota.com','duck.com')
$$;
alter table public.profiles add column if not exists email_domain text;
create or replace function public.profiles_set_domain() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.email_domain := lower(split_part(coalesce(auth.jwt()->>'email',''), '@', 2));
  new.approved := exists (select 1 from public.admins a where a.id = auth.uid());
  return new;
end $$;
drop trigger if exists profiles_set_domain on public.profiles;
create trigger profiles_set_domain before insert on public.profiles for each row execute function public.profiles_set_domain();
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles for insert to authenticated with check (
  id = auth.uid() and (not public.is_free_email(auth.jwt()->>'email') or exists (select 1 from public.admins a where a.id = auth.uid())));

-- Only admins can approve or un-approve someone
create or replace function public.set_approved(member uuid, ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admins where id = auth.uid()) then
    raise exception 'Only admins can approve members';
  end if;
  update public.profiles set approved = ok where id = member;
end $$;
revoke execute on function public.set_approved(uuid, boolean) from public, anon;
grant execute on function public.set_approved(uuid, boolean) to authenticated;

-- Events can only be added or changed by approved members
drop policy if exists "own events insert" on public.events;
drop policy if exists "own events update" on public.events;
create policy "own events insert" on public.events for insert to authenticated with check (
  owner = auth.uid() and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.approved
      and ind = any(p.inds)
      and (p.role in ('rep','brand','dealer') or p.coord)
      and (stream_url is null or p.coord)));
create policy "own events update" on public.events for update to authenticated using (owner = auth.uid()) with check (
  owner = auth.uid() and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.approved
      and ind = any(p.inds)
      and (p.role in ('rep','brand','dealer') or p.coord)
      and (stream_url is null or p.coord)));

-- Make you the admin, and approve your own account
insert into public.admins (id) select id from auth.users where email = 'YOUR-EMAIL-HERE' on conflict do nothing;
update public.profiles set approved = true where id in (select id from public.admins);
