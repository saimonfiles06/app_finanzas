-- Límite de filas por usuario en cada tabla, para evitar abusos de cuota
-- usando la API directamente (los límites de la app solo existen en el cliente).

create or replace function public.limitar_filas_usuario()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_maximo integer := tg_argv[0]::integer;
  v_actual integer;
begin
  execute format(
    'select count(*) from %I.%I where usuario_id = $1',
    tg_table_schema, tg_table_name
  )
  into v_actual
  using new.usuario_id;

  if v_actual >= v_maximo then
    raise exception using
      errcode = 'P0001',
      message = format(
        'Has alcanzado el límite de %s elementos en esta sección.',
        v_maximo
      );
  end if;

  return new;
end;
$$;

revoke all on function public.limitar_filas_usuario() from public, anon, authenticated;

create trigger limite_filas before insert on public.bancos
  for each row execute function public.limitar_filas_usuario(50);
create trigger limite_filas before insert on public.categorias
  for each row execute function public.limitar_filas_usuario(300);
create trigger limite_filas before insert on public.objetivos
  for each row execute function public.limitar_filas_usuario(50);
create trigger limite_filas before insert on public.presupuestos
  for each row execute function public.limitar_filas_usuario(300);
create trigger limite_filas before insert on public.registros
  for each row execute function public.limitar_filas_usuario(50000);
create trigger limite_filas before insert on public.aportaciones_objetivos
  for each row execute function public.limitar_filas_usuario(10000);
create trigger limite_filas before insert on public.inversiones
  for each row execute function public.limitar_filas_usuario(10000);
create trigger limite_filas before insert on public.traspasos
  for each row execute function public.limitar_filas_usuario(10000);