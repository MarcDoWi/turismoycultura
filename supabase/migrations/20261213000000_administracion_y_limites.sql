-- =============================================================================
-- TurismoYCultura · administradores y límite de envíos
--
-- Qué hace:
--   1. Crea el rol de administrador (tabla administradores + función es_admin).
--   2. Deja que los administradores editen el contenido turístico: lugares
--      (monumentos), fiestas, leyendas y los textos de cada municipio.
--   3. Deja que los administradores vean y corrijan los perfiles de usuario y
--      borren cuentas por correo (función admin_borrar_cuenta).
--   4. Deja que los administradores lean, marquen y borren los mensajes de
--      contacto.
--   5. Limita cuántos mensajes y suscripciones se pueden enviar desde una
--      misma conexión, para frenar el spam.
--
-- Se puede ejecutar varias veces.
--
-- Para nombrar administrador a alguien, cuando ya tenga cuenta en la web:
--   insert into public.administradores (usuario_id)
--   select id from auth.users where email = 'correo@ejemplo.es';
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Administradores
-- -----------------------------------------------------------------------------

-- Quién es administrador. Solo se cambia desde el panel de Supabase (SQL
-- Editor o Table Editor): la web no puede leerla ni escribirla.
create table if not exists public.administradores (
  usuario_id  uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);
alter table public.administradores enable row level security;
revoke all on public.administradores from anon, authenticated;

-- ¿Es administrador quien hace la petición? La usan las políticas RLS y la web,
-- para enseñar el botón del panel. Es security definer para poder consultar la
-- tabla anterior, que la web no puede leer directamente.
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores where usuario_id = (select auth.uid())
  );
$$;
revoke execute on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;


-- -----------------------------------------------------------------------------
-- 2. Contenido turístico
--
-- Antes, los roles de la web tenían permisos de escritura heredados en las
-- tablas del E/R (los frenaba RLS, que no tenía políticas de escritura). Se
-- quitan y se dan solo los que usa el panel de administración.
-- -----------------------------------------------------------------------------

revoke insert, update, delete, truncate on
  public.municipios, public.monumentos, public.monumento_secciones,
  public.monumento_curiosidades, public.negocios, public.imagenes_negocio,
  public.leyendas, public.fiestas
from anon, authenticated;

-- Municipios: solo se editan sus textos. Crear o borrar un municipio necesita
-- además su polígono y su foto en el código (src/data).
grant update (descripcion, sena, historia, gastronomia) on public.municipios to authenticated;
drop policy if exists "Administrar" on public.municipios;
create policy "Administrar" on public.municipios
  for update to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

-- Lugares, fiestas y leyendas: alta, edición y borrado.
grant insert, update, delete on public.monumentos, public.fiestas, public.leyendas to authenticated;

do $$
declare
  tabla text;
begin
  foreach tabla in array array['monumentos', 'fiestas', 'leyendas'] loop
    execute format('drop policy if exists "Añadir (admin)" on public.%I', tabla);
    execute format('drop policy if exists "Editar (admin)" on public.%I', tabla);
    execute format('drop policy if exists "Borrar (admin)" on public.%I', tabla);
    execute format(
      'create policy "Añadir (admin)" on public.%I for insert to authenticated
         with check ((select public.es_admin()))', tabla);
    execute format(
      'create policy "Editar (admin)" on public.%I for update to authenticated
         using ((select public.es_admin())) with check ((select public.es_admin()))', tabla);
    execute format(
      'create policy "Borrar (admin)" on public.%I for delete to authenticated
         using ((select public.es_admin()))', tabla);
  end loop;
end $$;


-- -----------------------------------------------------------------------------
-- 3. Usuarios
-- -----------------------------------------------------------------------------

-- Cada usuario ve y edita su perfil; los administradores, todos. Se juntan en
-- una sola política por acción (dos políticas permisivas obligan a Postgres a
-- evaluar las dos en cada consulta).
drop policy if exists "Ver mi perfil" on public.perfiles;
drop policy if exists "Ver perfiles" on public.perfiles;
create policy "Ver perfiles" on public.perfiles
  for select to authenticated
  using ((select auth.uid()) = id or (select public.es_admin()));

drop policy if exists "Editar mi perfil" on public.perfiles;
drop policy if exists "Editar perfiles" on public.perfiles;
create policy "Editar perfiles" on public.perfiles
  for update to authenticated
  using ((select auth.uid()) = id or (select public.es_admin()))
  with check ((select auth.uid()) = id or (select public.es_admin()));

-- Borra una cuenta a partir de su correo. Al borrar el usuario de Auth se borra
-- también su perfil (on delete cascade). Si borrar_rastro es true, se borran
-- además sus mensajes de contacto y su suscripción, que guardan el correo.
create or replace function public.admin_borrar_cuenta(correo text, borrar_rastro boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  email_limpio text := lower(btrim(correo));
  objetivo uuid;
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede borrar cuentas.' using errcode = '42501';
  end if;

  select id into objetivo from auth.users where lower(email) = email_limpio;
  if objetivo is null then
    raise exception 'No hay ninguna cuenta con el correo %.', email_limpio using errcode = 'P0002';
  end if;
  if objetivo = (select auth.uid()) then
    raise exception 'No puedes borrar tu propia cuenta desde el panel.' using errcode = '22023';
  end if;
  if exists (select 1 from public.administradores where usuario_id = objetivo) then
    raise exception 'Esa cuenta es de un administrador: quítale antes el rol desde Supabase.'
      using errcode = '22023';
  end if;

  if borrar_rastro then
    delete from public.mensajes where usuario_id = objetivo or lower(email) = email_limpio;
    delete from public.suscripciones where lower(email) = email_limpio;
  end if;
  delete from auth.users where id = objetivo;
end;
$$;
revoke execute on function public.admin_borrar_cuenta(text, boolean) from public, anon;
grant execute on function public.admin_borrar_cuenta(text, boolean) to authenticated;


-- -----------------------------------------------------------------------------
-- 4. Mensajes de contacto
-- -----------------------------------------------------------------------------

alter table public.mensajes add column if not exists leido boolean not null default false;
create index if not exists mensajes_usuario_id_idx on public.mensajes (usuario_id);

grant select, delete on public.mensajes to authenticated;
grant update (leido) on public.mensajes to authenticated;

drop policy if exists "Leer (admin)" on public.mensajes;
create policy "Leer (admin)" on public.mensajes
  for select to authenticated using ((select public.es_admin()));

drop policy if exists "Marcar leído (admin)" on public.mensajes;
create policy "Marcar leído (admin)" on public.mensajes
  for update to authenticated
  using ((select public.es_admin()))
  with check ((select public.es_admin()));

drop policy if exists "Borrar (admin)" on public.mensajes;
create policy "Borrar (admin)" on public.mensajes
  for delete to authenticated using ((select public.es_admin()));


-- -----------------------------------------------------------------------------
-- 5. Límite de envíos (mensajes y suscripciones)
--
-- Cada envío desde la web apunta en registro_envios de qué conexión viene
-- (un hash de la IP, no la IP) y cuándo. Antes de guardar uno nuevo se cuentan
-- los recientes; si se pasa del límite, el envío se rechaza con el código
-- PT429, que la API devuelve como HTTP 429 (Too Many Requests).
--
-- Los registros se borran solos a las 24 horas. Lo que se hace desde el panel
-- de Supabase o con la clave de servicio no tiene límite.
-- -----------------------------------------------------------------------------

create table if not exists public.registro_envios (
  id      bigint generated always as identity primary key,
  creado  timestamptz not null default now(),
  tipo    text not null,   -- 'mensajes' o 'suscripciones'
  origen  text not null    -- sha256 de la IP de quien envía
);
create index if not exists registro_envios_origen_idx on public.registro_envios (tipo, origen, creado);
create index if not exists registro_envios_creado_idx on public.registro_envios (creado);
alter table public.registro_envios enable row level security;
revoke all on public.registro_envios from anon, authenticated;

create or replace function public.limitar_envios()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- Límites por conexión y globales (de toda la web), por tipo de envío.
  max_10_minutos constant int := 3;
  max_dia        constant int := 10;
  max_global_hora constant int := 60;

  cabeceras json := nullif(current_setting('request.headers', true), '')::json;
  rol text := nullif(current_setting('request.jwt.claims', true), '')::json ->> 'role';
  ip text;
  huella text;
begin
  -- Sin petición web (SQL Editor) o con la clave de servicio: sin límite.
  if cabeceras is null or rol is null or rol not in ('anon', 'authenticated') then
    return new;
  end if;

  -- Supabase pone la IP real del visitante en estas cabeceras.
  ip := btrim(split_part(coalesce(
    cabeceras ->> 'cf-connecting-ip',
    cabeceras ->> 'x-real-ip',
    cabeceras ->> 'x-forwarded-for',
    'desconocida'), ',', 1));
  huella := encode(sha256(convert_to(ip, 'UTF8')), 'hex');

  delete from public.registro_envios where creado < now() - interval '1 day';

  if (select count(*) from public.registro_envios
      where tipo = tg_table_name and origen = huella
        and creado > now() - interval '10 minutes') >= max_10_minutos
  or (select count(*) from public.registro_envios
      where tipo = tg_table_name and origen = huella) >= max_dia
  or (select count(*) from public.registro_envios
      where tipo = tg_table_name and creado > now() - interval '1 hour') >= max_global_hora
  then
    raise exception 'Demasiados envíos seguidos. Espera un rato y vuelve a probar.'
      using errcode = 'PT429';
  end if;

  insert into public.registro_envios (tipo, origen) values (tg_table_name, huella);
  return new;
end;
$$;
revoke execute on function public.limitar_envios() from public, anon, authenticated;

drop trigger if exists limitar_envios on public.mensajes;
create trigger limitar_envios
  before insert on public.mensajes
  for each row execute function public.limitar_envios();

drop trigger if exists limitar_envios on public.suscripciones;
create trigger limitar_envios
  before insert on public.suscripciones
  for each row execute function public.limitar_envios();


-- -----------------------------------------------------------------------------
-- 6. Avisos del asesor de seguridad de Supabase
-- -----------------------------------------------------------------------------

-- rls_auto_enable() es un trigger de eventos del proyecto: no debe poder
-- llamarse desde la API.
do $$
begin
  if exists (select 1 from pg_proc where oid = to_regproc('public.rls_auto_enable')) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
