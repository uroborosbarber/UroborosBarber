-- UROBOROS BARBERÍA · Ejecutar en Supabase SQL Editor
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.services (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 description text not null default '',
 price integer not null check(price>=0),
 duration_minutes integer not null check(duration_minutes between 5 and 600),
 category text not null check(category in ('ESENCIALES','PREMIUM','INSIGNIA')),
 includes text[] not null default '{}',
 active boolean not null default true,
 featured boolean not null default false,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);

create table if not exists public.business_hours (
 id uuid primary key default gen_random_uuid(),
 weekday smallint not null check(weekday between 0 and 6),
 opens time not null,
 closes time not null,
 enabled boolean not null default true,
 check(closes>opens),
 unique(weekday)
);
create table if not exists public.breaks (
 id uuid primary key default gen_random_uuid(),
 weekday smallint not null check(weekday between 0 and 6),
 starts time not null,
 ends time not null,
 check(ends>starts)
);
create table if not exists public.blocked_periods (
 id uuid primary key default gen_random_uuid(),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 reason text not null default '',
 check(ends_at>starts_at)
);
create table if not exists public.special_hours (
 id uuid primary key default gen_random_uuid(),
 work_date date not null unique,
 opens time,
 closes time,
 enabled boolean not null default true,
 check((not enabled) or (opens is not null and closes is not null and closes>opens))
);
create table if not exists public.bookings (
 id uuid primary key default gen_random_uuid(),
 booking_number text not null unique default upper(substr(encode(gen_random_bytes(6),'hex'),1,10)),
 customer_name text not null check(length(trim(customer_name)) between 2 and 90),
 customer_phone text not null check(length(regexp_replace(customer_phone,'\D','','g')) between 7 and 20),
 service_id uuid references public.services(id) on delete restrict,
 service_name text not null,
 price integer not null check(price>=0),
 duration_minutes integer not null check(duration_minutes between 5 and 600),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status text not null default 'CONFIRMADA' check(status in ('CONFIRMADA','CANCELADA','COMPLETADA')),
 created_at timestamptz not null default now(),
 check(ends_at>starts_at)
);

-- Impide solapamientos incluso ante dos solicitudes concurrentes.
alter table public.bookings drop constraint if exists bookings_no_overlap;
alter table public.bookings add constraint bookings_no_overlap
 exclude using gist (tstzrange(starts_at,ends_at,'[)') with &&)
 where (status='CONFIRMADA');

create index if not exists bookings_starts_at_idx on public.bookings(starts_at);
create index if not exists bookings_phone_idx on public.bookings(customer_phone);
create index if not exists bookings_status_idx on public.bookings(status);

alter table public.services enable row level security;
alter table public.business_hours enable row level security;
alter table public.breaks enable row level security;
alter table public.blocked_periods enable row level security;
alter table public.special_hours enable row level security;
alter table public.bookings enable row level security;

create policy "public can read active services" on public.services for select using(active or (select auth.role())='authenticated');
create policy "admin manages services" on public.services for all to authenticated using(true) with check(true);
create policy "public reads hours" on public.business_hours for select using(true);
create policy "admin manages hours" on public.business_hours for all to authenticated using(true) with check(true);
create policy "public reads breaks" on public.breaks for select using(true);
create policy "admin manages breaks" on public.breaks for all to authenticated using(true) with check(true);
create policy "public reads special hours" on public.special_hours for select using(true);
create policy "admin manages special hours" on public.special_hours for all to authenticated using(true) with check(true);
create policy "public reads blocked periods" on public.blocked_periods for select using(true);
create policy "admin manages blocked periods" on public.blocked_periods for all to authenticated using(true) with check(true);
create policy "admin reads bookings" on public.bookings for select to authenticated using(true);
create policy "admin updates bookings" on public.bookings for update to authenticated using(true) with check(true);
-- No policy for anonymous direct access to bookings: all public creation occurs via RPC.

insert into public.services(name,description,price,duration_minutes,category,includes,featured,sort_order) values
('CORTE','Corte de cabello personalizado.',20,30,'ESENCIALES',array['Corte de cabello'],false,1),
('CORTE CON BARBA Y CEJAS','Incluye corte de cabello, arreglo de barba y diseño de cejas.',30,45,'ESENCIALES',array['Corte de cabello','Arreglo de barba','Diseño de cejas'],false,2),
('CORTE CON BARBA','Incluye corte de cabello y arreglo de barba.',28,40,'ESENCIALES',array['Corte de cabello','Arreglo de barba'],false,3),
('CORTE + CEJAS','Incluye corte de cabello y diseño de cejas.',24,35,'ESENCIALES',array['Corte de cabello','Diseño de cejas'],false,4),
('LÍNEAS','Diseño de líneas y detalles de precisión.',5,15,'ESENCIALES',array['Diseño de líneas'],false,5),
('CORTE ÓNIX','',35,55,'PREMIUM',array['Corte de cabello','Diseño de cejas','Mascarilla negra','Masaje ocular'],true,6),
('CORTE ALQUIMIA','',40,65,'PREMIUM',array['Corte de cabello','Diseño de cejas','Mascarilla negra','Semilimpieza facial'],true,7),
('UROBOROS AU''REO','Experiencia completa, corte, barba, cejas, limpieza facial profunda, malé facial y una bebida incluida.',50,90,'INSIGNIA',array['Corte','Barba','Cejas','Limpieza facial profunda','Malé facial','Una bebida incluida'],true,8)
on conflict do nothing;

-- Horario inicial: lunes a sábado 09:00–19:00; domingo cerrado.
insert into public.business_hours(weekday,opens,closes,enabled) values
(0,'09:00','19:00',false),(1,'09:00','19:00',true),(2,'09:00','19:00',true),
(3,'09:00','19:00',true),(4,'09:00','19:00',true),(5,'09:00','19:00',true),(6,'09:00','19:00',true)
on conflict(weekday) do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select auth.uid() is not null $$;

-- Devuelve slots en intervalos de 30 minutos, en hora local Bogotá.
create or replace function public.get_available_slots(p_service_id uuid,p_date date)
returns table(starts_at timestamptz,ends_at timestamptz)
language plpgsql security definer set search_path=public
as $$
declare v_service public.services%rowtype; v_open time; v_close time; v_enabled boolean;
 v_local timestamp; v_start timestamptz; v_end timestamptz; v_day smallint;
begin
 select * into v_service from public.services where id=p_service_id and active=true;
 if not found then return; end if;
 if p_date < (now() at time zone 'America/Bogota')::date then return; end if;
 v_day:=extract(dow from p_date)::smallint;
 select enabled,opens,closes into v_enabled,v_open,v_close from public.special_hours where work_date=p_date;
 if not found then
   select enabled,opens,closes into v_enabled,v_open,v_close from public.business_hours where weekday=v_day;
 end if;
 if coalesce(v_enabled,false)=false or v_open is null or v_close is null then return; end if;
 v_local:=p_date+v_open;
 while v_local + make_interval(mins=>v_service.duration_minutes) <= p_date+v_close loop
   v_start:=v_local at time zone 'America/Bogota';
   v_end:=(v_local+make_interval(mins=>v_service.duration_minutes)) at time zone 'America/Bogota';
   if v_start>now()
    and not exists(select 1 from public.breaks b where b.weekday=v_day and tsrange(v_local,v_local+make_interval(mins=>v_service.duration_minutes),'[)') && tsrange(p_date+b.starts,p_date+b.ends,'[)'))
    and not exists(select 1 from public.blocked_periods x where tstzrange(x.starts_at,x.ends_at,'[)') && tstzrange(v_start,v_end,'[)'))
    and not exists(select 1 from public.bookings b where b.status='CONFIRMADA' and tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(v_start,v_end,'[)'))
   then starts_at:=v_start;ends_at:=v_end;return next;end if;
   v_local:=v_local+interval '30 minutes';
 end loop;
end $$;

create or replace function public.create_booking(p_service_id uuid,p_starts_at timestamptz,p_customer_name text,p_customer_phone text)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_service public.services%rowtype; v_end timestamptz; v_booking public.bookings%rowtype; v_date date;
begin
 if length(trim(p_customer_name)) not between 2 and 90 then raise exception 'INVALID_NAME'; end if;
 if length(regexp_replace(p_customer_phone,'\D','','g')) not between 7 and 20 then raise exception 'INVALID_PHONE'; end if;
 select * into v_service from public.services where id=p_service_id and active=true for share;
 if not found then raise exception 'SERVICE_UNAVAILABLE'; end if;
 v_end:=p_starts_at+make_interval(mins=>v_service.duration_minutes);
 v_date:=(p_starts_at at time zone 'America/Bogota')::date;
 if not exists(select 1 from public.get_available_slots(p_service_id,v_date) s where s.starts_at=p_starts_at and s.ends_at=v_end) then raise exception 'SLOT_UNAVAILABLE'; end if;
 insert into public.bookings(customer_name,customer_phone,service_id,service_name,price,duration_minutes,starts_at,ends_at)
 values(trim(p_customer_name),trim(p_customer_phone),v_service.id,v_service.name,v_service.price,v_service.duration_minutes,p_starts_at,v_end)
 returning * into v_booking;
 return jsonb_build_object('id',v_booking.id,'booking_number',v_booking.booking_number,'service_name',v_booking.service_name,'price',v_booking.price,'starts_at',v_booking.starts_at,'status',v_booking.status);
exception when exclusion_violation then raise exception 'SLOT_UNAVAILABLE';
end $$;

create or replace function public.admin_update_booking_status(p_booking_id uuid,p_status text)
returns void language plpgsql security definer set search_path=public
as $$
begin
 if auth.uid() is null then raise exception 'UNAUTHORIZED'; end if;
 if p_status not in ('CANCELADA','COMPLETADA') then raise exception 'INVALID_STATUS'; end if;
 update public.bookings set status=p_status where id=p_booking_id;
end $$;

revoke all on function public.create_booking(uuid,timestamptz,text,text) from public;
grant execute on function public.create_booking(uuid,timestamptz,text,text) to anon,authenticated;
grant execute on function public.get_available_slots(uuid,date) to anon,authenticated;
grant execute on function public.admin_update_booking_status(uuid,text) to authenticated;

-- Habilitar eventos Realtime para el panel (si la publicación existe).
do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; when undefined_object then null; end $$;
