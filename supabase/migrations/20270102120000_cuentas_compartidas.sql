-- Cuentas compartidas: una persona (miembro) trabaja sobre los datos de otra (propietario).
-- Los datos siguen guardados con el usuario_id del propietario; lo único que cambia es qué
-- identificador usa la base de datos para decidir "de quién son estos datos":
-- public.uid_efectivo() = el propietario si la sesión es de un miembro, o el propio usuario si no.

-- 1. Tabla de vínculos. Solo se gestiona desde el SQL Editor: nadie de la app puede leerla ni escribirla.
create table if not exists public.cuentas_compartidas (
  miembro_id uuid primary key references auth.users (id) on delete cascade,
  propietario_id uuid not null references auth.users (id) on delete cascade,
  fecha_creacion timestamptz not null default now(),
  constraint cuentas_compartidas_distintos check (miembro_id <> propietario_id)
);

alter table public.cuentas_compartidas enable row level security;
revoke all on public.cuentas_compartidas from public, anon, authenticated;

-- 2. Función que sustituye a auth.uid() para los datos.
create or replace function public.uid_efectivo()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.propietario_id from public.cuentas_compartidas c
      where c.miembro_id = (select auth.uid())),
    (select auth.uid())
  )
$$;

revoke all on function public.uid_efectivo() from public, anon;
grant execute on function public.uid_efectivo() to authenticated;

-- 3. Políticas: mismas reglas de siempre, pero con uid_efectivo().
--    (perfiles no se toca: cada persona tiene su propio perfil y su propio tema.)
do $$
declare
  t text;
begin
  foreach t in array array[
    'aportaciones_objetivos', 'bancos', 'categorias', 'objetivos',
    'presupuestos', 'registros', 'inversiones'
  ]
  loop
    execute format('drop policy if exists propio on public.%I', t);
    execute format(
      'create policy propio on public.%I for all to authenticated '
      || 'using (usuario_id = (select public.uid_efectivo())) '
      || 'with check (usuario_id = (select public.uid_efectivo()))',
      t
    );
  end loop;
end $$;

drop policy if exists ver on public.movimientos_bancos;
create policy ver on public.movimientos_bancos for select to authenticated
  using (usuario_id = (select public.uid_efectivo()));

drop policy if exists traspasos_propio on public.traspasos;
create policy traspasos_propio on public.traspasos for select to authenticated
  using (usuario_id = (select public.uid_efectivo()));

-- 4. Valor por defecto de usuario_id al insertar.
do $$
declare
  t text;
begin
  foreach t in array array[
    'aportaciones_objetivos', 'bancos', 'categorias', 'objetivos',
    'presupuestos', 'registros', 'inversiones', 'traspasos'
  ]
  loop
    execute format(
      'alter table public.%I alter column usuario_id set default public.uid_efectivo()', t
    );
  end loop;
end $$;

-- 5. Funciones que llama la app: donde ponía auth.uid() pasa a poner uid_efectivo().
--    Se conserva el resto de la definición (incluida la comprobación del segundo factor).
do $$
declare
  f record;
  def text;
  nuevo text;
  pendientes integer;
begin
  for f in
    select p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'archivar_banco', 'restaurar_banco', 'ajustar_saldo', 'saldo_bloqueado',
        'ejecutar_traspaso', 'actualizar_traspaso', 'eliminar_traspaso'
      )
  loop
    def := pg_get_functiondef(f.oid);
    nuevo := replace(def, 'auth.uid()', 'public.uid_efectivo()');
    if nuevo <> def then
      execute nuevo;
    end if;
  end loop;

  select count(*) into pendientes
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in (
      'archivar_banco', 'restaurar_banco', 'ajustar_saldo', 'saldo_bloqueado',
      'ejecutar_traspaso', 'actualizar_traspaso', 'eliminar_traspaso'
    )
    and pg_get_functiondef(p.oid) like '%auth.uid()%';

  if pendientes <> 0 then
    raise exception 'Quedan % funciones usando auth.uid()', pendientes;
  end if;
end $$;