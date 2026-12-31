-- Run in Supabase SQL Editor. Only missing profiles are added.
insert into public.profiles (id, full_name, role)
select id, coalesce(raw_user_meta_data ->> 'full_name', ''), 'customer'
from auth.users
on conflict (id) do nothing;

select u.email, u.email_confirmed_at, p.full_name, p.role, p.technician_verified
from auth.users u left join public.profiles p on p.id = u.id
order by u.created_at desc;

select tgname from pg_trigger
where tgrelid = 'auth.users'::regclass and not tgisinternal and tgenabled <> 'D';
