create type public.app_role as enum ('administrador', 'personal');

create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null,
  apellido text not null,
  correo text not null,
  usuario text not null,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create unique index perfiles_usuario_key on public.perfiles (lower(usuario));
create unique index perfiles_correo_key on public.perfiles (lower(correo));

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
create unique index user_roles_un_administrador on public.user_roles (role) where role = 'administrador';

create table public.pacientes (
  id uuid primary key default gen_random_uuid(),
  cedula text not null unique,
  nombre text not null,
  apellido text not null,
  creado_en timestamptz not null default now(),
  constraint pacientes_cedula_no_vacia check (length(btrim(cedula)) > 0),
  constraint pacientes_nombre_no_vacio check (length(btrim(nombre)) > 0),
  constraint pacientes_apellido_no_vacio check (length(btrim(apellido)) > 0)
);

create table public.servicios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text not null default '',
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  constraint servicios_nombre_no_vacio check (length(btrim(nombre)) > 0)
);
create unique index servicios_nombre_key on public.servicios (lower(nombre));

create table public.citas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references public.pacientes(id) on delete restrict,
  fecha date not null,
  hora time not null,
  estado text not null default 'pendiente',
  servicio_id uuid not null references public.servicios(id) on delete restrict,
  observaciones text not null default '',
  personal_id uuid not null references public.perfiles(id) on delete restrict,
  creado_en timestamptz not null default now(),
  constraint citas_estado_valido check (estado in ('pendiente', 'atendida', 'cancelada'))
);
create index citas_paciente_id_idx on public.citas (paciente_id, fecha desc);
create index citas_servicio_id_idx on public.citas (servicio_id);
create index citas_personal_fecha_idx on public.citas (personal_id, fecha);
create index citas_fecha_idx on public.citas (fecha, hora);
create unique index citas_sin_doble_horario on public.citas (personal_id, fecha, hora) where estado <> 'cancelada';

grant select on public.perfiles to authenticated;
grant all on public.perfiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
grant select, insert, update on public.pacientes to authenticated;
grant all on public.pacientes to service_role;
grant select, insert, update, delete on public.servicios to authenticated;
grant all on public.servicios to service_role;
grant select, insert, update on public.citas to authenticated;
grant all on public.citas to service_role;

alter table public.perfiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.pacientes enable row level security;
alter table public.servicios enable row level security;
alter table public.citas enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r
    join public.perfiles p on p.id = r.user_id
    where r.user_id = _user_id and r.role = _role and p.activo
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.es_miembro()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r
    join public.perfiles p on p.id = r.user_id
    where r.user_id = auth.uid() and p.activo
  )
$$;
revoke execute on function public.es_miembro() from public, anon;
grant execute on function public.es_miembro() to authenticated, service_role;

create or replace function public.existe_administrador()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where role = 'administrador')
$$;
revoke execute on function public.existe_administrador() from public;
grant execute on function public.existe_administrador() to anon, authenticated, service_role;

create policy "Equipo activo ve perfiles" on public.perfiles for select to authenticated
using (id = (select auth.uid()) or (select public.es_miembro()));

create policy "Rol propio o administrador" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'administrador')));

create policy "Equipo activo ve pacientes" on public.pacientes for select to authenticated
using ((select public.es_miembro()));
create policy "Equipo activo registra pacientes" on public.pacientes for insert to authenticated
with check ((select public.es_miembro()));
create policy "Administrador edita pacientes" on public.pacientes for update to authenticated
using ((select public.has_role((select auth.uid()), 'administrador')))
with check ((select public.has_role((select auth.uid()), 'administrador')));

create policy "Ver servicios" on public.servicios for select to authenticated
using (
  (select public.has_role((select auth.uid()), 'administrador'))
  or ((select public.es_miembro()) and (
    activo or id in (select c.servicio_id from public.citas c where c.personal_id = (select auth.uid()))
  ))
);
create policy "Administrador crea servicios" on public.servicios for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'administrador')));
create policy "Administrador edita servicios" on public.servicios for update to authenticated
using ((select public.has_role((select auth.uid()), 'administrador')))
with check ((select public.has_role((select auth.uid()), 'administrador')));
create policy "Administrador elimina servicios" on public.servicios for delete to authenticated
using ((select public.has_role((select auth.uid()), 'administrador')));

create policy "Ver citas" on public.citas for select to authenticated
using (
  (select public.has_role((select auth.uid()), 'administrador'))
  or ((select public.es_miembro()) and personal_id = (select auth.uid()))
);
create policy "Registrar citas" on public.citas for insert to authenticated
with check (
  (select public.has_role((select auth.uid()), 'administrador'))
  or ((select public.es_miembro()) and personal_id = (select auth.uid()))
);
create policy "Actualizar citas" on public.citas for update to authenticated
using (
  (select public.has_role((select auth.uid()), 'administrador'))
  or ((select public.es_miembro()) and personal_id = (select auth.uid()))
)
with check (
  (select public.has_role((select auth.uid()), 'administrador'))
  or ((select public.es_miembro()) and personal_id = (select auth.uid()))
);

create or replace function public.citas_validar()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and auth.uid() is not null
     and not public.has_role(auth.uid(), 'administrador') then
    if new.paciente_id <> old.paciente_id or new.fecha <> old.fecha or new.hora <> old.hora
       or new.servicio_id <> old.servicio_id or new.personal_id <> old.personal_id
       or new.observaciones <> old.observaciones then
      raise exception 'Solo puedes cambiar el estado de tus citas';
    end if;
  end if;

  if tg_op = 'INSERT' or new.servicio_id <> old.servicio_id then
    if not exists (select 1 from public.servicios s where s.id = new.servicio_id and s.activo) then
      raise exception 'El servicio seleccionado no está activo';
    end if;
  end if;

  if tg_op = 'INSERT' or new.personal_id <> old.personal_id then
    if not exists (select 1 from public.perfiles p where p.id = new.personal_id and p.activo) then
      raise exception 'El trabajador seleccionado no está activo';
    end if;
  end if;

  return new;
end;
$$;
revoke execute on function public.citas_validar() from public, anon, authenticated;

create trigger citas_validar_trg before insert or update on public.citas
for each row execute function public.citas_validar();

insert into public.servicios (nombre, descripcion) values
  ('Masoterapia', 'Masaje terapéutico para aliviar tensión y dolor muscular.'),
  ('Rehabilitación física', 'Recuperación de movilidad y fuerza tras lesiones o cirugías.'),
  ('Terapia deportiva', 'Prevención y tratamiento de lesiones en deportistas.'),
  ('Electroterapia', 'Aplicación de corrientes eléctricas con fines terapéuticos.');