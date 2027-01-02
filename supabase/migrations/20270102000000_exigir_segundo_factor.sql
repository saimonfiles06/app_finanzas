-- Exige el segundo factor (AAL2) para acceder a los datos.
-- La app ya lo pide en pantalla, pero eso solo existe en el cliente: con la
-- contraseña y la API directa se podría saltar. Aquí se cierra en la base de datos.
--
-- INTERRUPTOR DE EMERGENCIA: para desactivar toda la exigencia de golpe basta con
-- redefinir la función de abajo para que devuelva siempre true (ver supabase/README.md).

-- 1. Función única que decide si la sesión ha pasado el segundo factor.
create or replace function public.sesion_aal2()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
$$;

revoke all on function public.sesion_aal2() from public, anon;
grant execute on function public.sesion_aal2() to authenticated;

-- 2. Política restrictiva en todas las tablas: se suma (AND) a las políticas
--    "propio"/"ver"/etc. que ya existen, no las sustituye.
do $$
declare
  t text;
begin
  foreach t in array array[
    'perfiles', 'bancos', 'categorias', 'objetivos', 'presupuestos', 'registros',
    'aportaciones_objetivos', 'inversiones', 'movimientos_bancos', 'traspasos'
  ]
  loop
    execute format('drop policy if exists exigir_aal2 on public.%I', t);
    execute format(
      'create policy exigir_aal2 on public.%I as restrictive for all to authenticated '
      || 'using ((select public.sesion_aal2()))',
      t
    );
  end loop;
end $$;

-- 3. Las funciones SECURITY DEFINER se saltan el RLS, así que comprueban el
--    segundo factor ellas mismas, como primera instrucción (antes de leer nada).
--    Se añade la comprobación sobre la definición ya existente, sin tocar el resto.
do $$
declare
  f record;
  def text;
  nuevo text;
  total integer;
begin
  for f in
    select p.oid, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'archivar_banco', 'restaurar_banco', 'ajustar_saldo',
        'ejecutar_traspaso', 'actualizar_traspaso', 'eliminar_traspaso'
      )
  loop
    def := pg_get_functiondef(f.oid);
    continue when def like '%sesion_aal2%';

    nuevo := regexp_replace(
      def,
      '(\s)BEGIN(\s)',
      E'\\1BEGIN\n    IF NOT public.sesion_aal2() THEN\n'
        || E'        RAISE EXCEPTION ''Verifica el segundo factor para realizar esta operación.''\n'
        || E'            USING ERRCODE = ''42501'';\n    END IF;\n\n\\2',
      'i'
    );

    if nuevo = def then
      raise exception 'No se ha podido añadir la comprobación a %', f.proname;
    end if;

    execute nuevo;
  end loop;

  select count(*) into total
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in (
      'archivar_banco', 'restaurar_banco', 'ajustar_saldo',
      'ejecutar_traspaso', 'actualizar_traspaso', 'eliminar_traspaso'
    )
    and pg_get_functiondef(p.oid) like '%sesion_aal2%';

  if total <> 6 then
    raise exception 'Se esperaban 6 funciones protegidas y hay %', total;
  end if;
end $$;