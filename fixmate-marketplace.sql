-- Run after the existing FixMate login setup. Safe to rerun.
begin;
create schema if not exists fixmate;
revoke all on schema fixmate from public, anon, authenticated;
create table if not exists fixmate.settings (
 singleton boolean primary key default true check(singleton),
 fee int not null default 12 check(fee between 0 and 100),
 areas text[] not null default array['Indiranagar','Koramangala','Whitefield'] check(cardinality(areas)>0)
);
insert into fixmate.settings default values on conflict do nothing;
create table if not exists fixmate.listings (
 id uuid primary key references public.profiles(id) on delete cascade,
 specialty text not null check(specialty in ('Electrical','Plumbing','AC repair','Carpentry','Mechanic','Cleaning')),
 area text not null check(length(trim(area)) between 1 and 80),
 price int not null check(price between 1 and 100000),
 available boolean not null default true,
 suspended boolean not null default false,
 promoted boolean not null default false,
 pro boolean not null default false
);
create table if not exists fixmate.visits (
 id uuid primary key default gen_random_uuid(),
 customer uuid not null references public.profiles(id),
 technician uuid not null references public.profiles(id),
 day date not null, slot text not null check(slot in ('10 AM','12 PM','3 PM','6 PM')),
 address text not null check(length(trim(address)) between 3 and 400),
 price int not null, fee int not null, specialty text not null,
 status int not null default 0 check(status between 0 and 4),
 cancel boolean not null default false, paid boolean not null default false,
 chat text[] not null default '{}', review text, stars int check(stars between 1 and 5),
 complaint text, resolved boolean not null default false,
 "Before" text, "After" text, created_at timestamptz default now(),
 check(customer<>technician)
);
create unique index if not exists fixmate_open_slot on fixmate.visits(technician,day,slot) where not cancel;
create index if not exists fixmate_customer on fixmate.visits(customer);
create index if not exists fixmate_technician on fixmate.visits(technician);
alter table fixmate.settings enable row level security;
alter table fixmate.listings enable row level security;
alter table fixmate.visits enable row level security;
revoke all on all tables in schema fixmate from public,anon,authenticated;

-- Keep the existing profile trigger and create listings only from valid signup fields.
create or replace function fixmate.signup_listing() returns trigger
language plpgsql security definer set search_path='' as $$
declare m jsonb;
begin
 if new.role='technician' then
 select raw_user_meta_data into m from auth.users where id=new.id;
 if m->>'specialty' in ('Electrical','Plumbing','AC repair','Carpentry','Mechanic','Cleaning')
 and length(trim(m->>'area')) between 1 and 80 and m->>'price' ~ '^[1-9][0-9]{0,4}$'
 and length(trim(new.full_name)) between 1 and 80 then
 insert into fixmate.listings(id,specialty,area,price) values(new.id,m->>'specialty',trim(m->>'area'),(m->>'price')::int);
 end if;
 end if;
 return new;
end; $$;
drop trigger if exists fixmate_listing_created on public.profiles;
create trigger fixmate_listing_created after insert on public.profiles for each row execute function fixmate.signup_listing();

create or replace function public.fixmate_market(action text, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 me uuid:=auth.uid(); kind text; cfg fixmate.settings; l fixmate.listings; v fixmate.visits;
 target uuid:=(payload->>'id')::uuid; d date; hr int; now_in timestamp:=now() at time zone 'Asia/Kolkata';
 msg text:=trim(payload->>'message');
begin
 select role into kind from public.profiles where id=me;
 if kind is null then raise exception 'Sign in with a FixMate profile.'; end if;
 select * into cfg from fixmate.settings;
 if action='read' then
 return jsonb_build_object('fee',cfg.fee,'areas',cfg.areas,
 'providers',coalesce((select jsonb_agg(jsonb_build_object(
 'id',a.id,'name',p.full_name,'specialty',a.specialty,'area',a.area,'price',a.price,
 'available',a.available,'verified',p.technician_verified,'promoted',a.promoted,
 'suspended',a.suspended,'pro',case when kind='admin' or me=a.id then a.pro end,
 'rating',(select round(avg(stars),1) from fixmate.visits where technician=a.id),
 'reviews',(select count(stars) from fixmate.visits where technician=a.id))
 order by a.promoted desc,p.full_name,a.id)
 from fixmate.listings a join public.profiles p on p.id=a.id
 where p.role='technician' and ((a.available and not a.suspended and exists(select from auth.users u where u.id=a.id and u.email_confirmed_at is not null)) or a.id=me or kind='admin')),'[]'),
 'jobs',coalesce((select jsonb_agg((to_jsonb(b)-'Before'-'After'-'chat') ||
 jsonb_build_object('name',t.full_name,'customer_name',c.full_name) ||
 case when b.id=target then jsonb_build_object('Before',b."Before",'After',b."After",'chat',b.chat) else '{}'::jsonb end
 order by b.created_at desc)
 from fixmate.visits b join public.profiles t on t.id=b.technician join public.profiles c on c.id=b.customer
 where me in (b.technician,b.customer) or kind='admin'),'[]'),
 'busy',coalesce((select jsonb_agg(jsonb_build_object('day',day,'slot',slot)) from fixmate.visits where technician=(payload->>'provider')::uuid and not cancel and day>=now_in::date),'[]'));
 elsif action='listing' and kind='technician' then
 if length(trim(payload->>'name')) between 1 and 80 then
 update public.profiles set full_name=trim(payload->>'name') where id=me;
 else raise exception 'Enter your public name.'; end if;
 insert into fixmate.listings(id,specialty,area,price,available)
 values(me,payload->>'specialty',trim(payload->>'area'),(payload->>'price')::int,(payload->>'available')::boolean)
 on conflict(id) do update set specialty=excluded.specialty,area=excluded.area,price=excluded.price,available=excluded.available;
 elsif action='book' and kind='customer' then
 select * into l from fixmate.listings where id=target and available and not suspended for update;
 if not found or not exists(select from public.profiles p join auth.users u on u.id=p.id where p.id=target and p.role='technician' and u.email_confirmed_at is not null) then raise exception 'Technician unavailable.'; end if;
 if l.price is distinct from (payload->>'price')::int or l.specialty is distinct from payload->>'specialty' or l.area is distinct from payload->>'area' then raise exception 'Listing changed. Review it and book again.'; end if;
 d:=(payload->>'day')::date;
 hr:=case payload->>'slot' when '10 AM' then 10 when '12 PM' then 12 when '3 PM' then 15 when '6 PM' then 18 end;
 if d+make_time(hr,0,0)<=now_in or d>now_in::date+6 then raise exception 'Select an upcoming time this week.'; end if;
 if coalesce(length(trim(payload->>'address')),0)<3 then raise exception 'Enter your street address.'; end if;
 insert into fixmate.visits(customer,technician,day,slot,address,price,fee,specialty)
 values(me,target,d,payload->>'slot',trim(payload->>'address')||', '||l.area,l.price,cfg.fee,l.specialty) returning id into target;
 return to_jsonb(target);
 elsif action='settings' and kind='admin' then
 update fixmate.settings set fee=coalesce((payload->>'fee')::int,fee),
 areas=case when payload?'areas' then array(select jsonb_array_elements_text(payload->'areas')) else areas end;
 elsif action='manage' and kind='admin' then
 update fixmate.listings set suspended=coalesce((payload->>'suspended')::boolean,suspended),
 promoted=coalesce((payload->>'promoted')::boolean,promoted),pro=coalesce((payload->>'pro')::boolean,pro) where id=target;
 if payload?'verified' then update public.profiles set technician_verified=(payload->>'verified')::boolean where id=target and role='technician'; end if;
 else
 select * into v from fixmate.visits where id=target and (me in (customer,technician) or kind='admin') for update;
 if not found then raise exception 'Booking unavailable.'; end if;
 if action='advance' and me=v.technician and not v.cancel and v.status<4 and (payload->>'status')::int=v.status+1 then
 update fixmate.visits set status=status+1 where id=target;
 elsif action='cancel' and not v.cancel and ((me=v.customer and v.status<2) or (me=v.technician and v.status=0)) then
 update fixmate.visits set cancel=true where id=target;
 elsif action='chat' and me in (v.customer,v.technician) and length(msg) between 1 and 2000 then
 update fixmate.visits set chat=array_append(chat,initcap(kind)||' · '||msg) where id=target;
 elsif action='photo' and me in (v.customer,v.technician) and length(msg)<910000 and msg ~ '^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$' and payload->>'key' in ('Before','After') then
 if payload->>'key'='Before' then update fixmate.visits set "Before"=msg where id=target;
 else update fixmate.visits set "After"=msg where id=target; end if;
 elsif action='review' and me=v.customer and v.status=4 and v.review is null and length(msg) between 1 and 2000 and (payload->>'stars')::int between 1 and 5 then
 update fixmate.visits set review=msg,stars=(payload->>'stars')::int where id=target;
 elsif action='complain' and me in (v.customer,v.technician) and v.complaint is null and length(msg) between 1 and 2000 then
 update fixmate.visits set complaint=msg where id=target;
 elsif action='resolve' and kind='admin' and v.complaint is not null then
 update fixmate.visits set resolved=true where id=target;
 elsif action='demo_pay' and me=v.customer and v.status=4 then
 update fixmate.visits set paid=true where id=target;
 else raise exception 'Action unavailable. Refresh the booking and try again.'; end if;
 end if;
 return 'true'::jsonb;
exception when unique_violation then raise exception 'This time was just booked. Choose another slot.';
end; $$;
revoke all on function public.fixmate_market(text,jsonb) from public,anon,authenticated;
grant execute on function public.fixmate_market(text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
