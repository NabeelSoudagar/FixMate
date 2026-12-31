-- FixMate | Run once in Supabase SQL Editor on a project without public.profiles.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'customer'
    check (role in ('customer','technician','admin')),
  technician_verified boolean not null default false,
  created_at timestamptz not null default now(),
  check (not technician_verified or role = 'technician')
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, update (full_name) on public.profiles to authenticated;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Edit own name" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create function public.fixmate_create_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'technician'
      then 'technician' else 'customer' end
  );
  return new;
end;
$$;

revoke execute on function public.fixmate_create_profile() from public, anon, authenticated;
create trigger fixmate_after_signup after insert on auth.users
  for each row execute function public.fixmate_create_profile();

-- Existing accounts start as customers. Review roles manually.
insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data ->> 'full_name', '') from auth.users
on conflict (id) do nothing;
commit;

-- Optional trusted operations. Replace the UUID and run one statement separately.
-- update public.profiles set role = 'admin', technician_verified = false where id = 'USER_UUID';
-- update public.profiles set technician_verified = true where id = 'USER_UUID' and role = 'technician';
