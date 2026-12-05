-- Barrio Accesible · esquema inicial (etapa 1)
-- Pegalo entero en Supabase > SQL Editor > New query > Run.

-- ---------- municipios (cada uno gestiona su zona)
create table if not exists public.municipios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  -- rectángulo que cubre el partido (sur, oeste, norte, este)
  s double precision not null, w double precision not null,
  n double precision not null, e double precision not null,
  created_at timestamptz not null default now()
);
alter table public.municipios enable row level security;
drop policy if exists "municipios visibles" on public.municipios;
create policy "municipios visibles" on public.municipios for select using (true);

-- ---------- perfiles y roles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null default 'comercio' check (role in ('comercio','municipio','admin')),
  municipio_id uuid references public.municipios on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ¿El usuario es de algún municipio (o admin)?
create or replace function public.is_municipio() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('municipio','admin'));
$$;
-- ¿El usuario gestiona este punto? (admin: todo; municipio: solo su zona)
create or replace function public.gestiona(plat double precision, plng double precision) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p left join public.municipios m on m.id = p.municipio_id
    where p.id = auth.uid() and (p.role = 'admin' or (p.role = 'municipio' and plat between m.s and m.n and plng between m.w and m.e))
  );
$$;

-- ---------- lugares cargados por comercios o por el municipio
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users on delete set null,
  source text not null default 'comercio' check (source in ('comercio','municipio')),
  name text not null check (char_length(name) between 2 and 120),
  rubro text,
  description text check (char_length(description) <= 600),
  address text,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  phone text,
  whatsapp text,
  website text,
  hours text,
  features jsonb not null default '{}'::jsonb,   -- { "rampa": true, "bano": false, ... }
  photos text[] not null default '{}',
  status text not null default 'pendiente' check (status in ('pendiente','aprobado','rechazado')),
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists places_geo on public.places (lat, lng);
create index if not exists places_status on public.places (status);

-- Si un comercio edita su ficha, vuelve a revisión.
create or replace function public.places_before_update() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if not public.gestiona(new.lat, new.lng) then
    new.status := 'pendiente';
    new.review_note := null;
    new.owner_id := old.owner_id;
    new.source := old.source;
  end if;
  return new;
end $$;
drop trigger if exists places_bu on public.places;
create trigger places_bu before update on public.places
  for each row execute function public.places_before_update();

-- ---------- reportes de vecinos
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  type text not null,
  detail text check (char_length(detail) <= 600),
  lat double precision not null,
  lng double precision not null,
  photo text,
  status text not null default 'Nuevo' check (status in ('Nuevo','En curso','Resuelto')),
  created_at timestamptz not null default now()
);
create index if not exists reports_geo on public.reports (lat, lng);

-- ---------- seguridad (RLS)
alter table public.profiles enable row level security;
alter table public.places enable row level security;
alter table public.reports enable row level security;

drop policy if exists "perfil propio" on public.profiles;
create policy "perfil propio" on public.profiles for select using (id = auth.uid());

drop policy if exists "ver aprobados o propios" on public.places;
create policy "ver aprobados o propios" on public.places for select
  using (status = 'aprobado' or owner_id = auth.uid() or public.gestiona(lat, lng));

drop policy if exists "comercio crea su lugar" on public.places;
create policy "comercio crea su lugar" on public.places for insert to authenticated
  with check ((owner_id = auth.uid() and status = 'pendiente' and source = 'comercio') or public.gestiona(lat, lng));

drop policy if exists "comercio edita su lugar" on public.places;
create policy "comercio edita su lugar" on public.places for update to authenticated
  using (owner_id = auth.uid() or public.gestiona(lat, lng));

drop policy if exists "borrar" on public.places;
create policy "borrar" on public.places for delete to authenticated
  using (owner_id = auth.uid() or public.gestiona(lat, lng));

drop policy if exists "todos ven reportes" on public.reports;
create policy "todos ven reportes" on public.reports for select using (true);

drop policy if exists "cualquiera reporta" on public.reports;
create policy "cualquiera reporta" on public.reports for insert to anon, authenticated
  with check (status = 'Nuevo');

drop policy if exists "municipio gestiona reportes" on public.reports;
create policy "municipio gestiona reportes" on public.reports for update to authenticated
  using (public.gestiona(lat, lng));

-- ---------- fotos (Storage)
insert into storage.buckets (id, name, public) values ('fotos','fotos', true)
  on conflict (id) do nothing;

drop policy if exists "fotos publicas" on storage.objects;
create policy "fotos publicas" on storage.objects for select using (bucket_id = 'fotos');

drop policy if exists "subir foto de reporte" on storage.objects;
create policy "subir foto de reporte" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'reportes');

drop policy if exists "subir foto de local" on storage.objects;
create policy "subir foto de local" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'locales' and (storage.foldername(name))[2] = auth.uid()::text);

-- ---------- dar de alta un municipio y su usuario
-- 1) Cargá el municipio con el rectángulo de su zona (ejemplo aproximado para Morón; ajustalo):
-- insert into public.municipios (nombre, s, w, n, e) values ('Morón', -34.70, -58.67, -34.61, -58.56);
-- 2) La persona del municipio entra una vez en /municipio con su mail. Después la asociás:
-- update public.profiles set role = 'municipio', municipio_id = (select id from public.municipios where nombre = 'Morón')
--   where id = (select id from auth.users where email = 'persona@municipio.gob.ar');
-- 3) Vos como administradora de toda la plataforma:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'tu-mail@ejemplo.com');
