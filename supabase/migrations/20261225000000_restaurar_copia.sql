-- Restaura una copia de seguridad en una cuenta sin datos.
-- Todo se ejecuta en una sola transacción: se importa todo o nada.
create or replace function public.restaurar_copia(p_datos jsonb)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  f jsonb;
  v_id bigint;
  v_traspaso uuid;
  -- Relacionan la referencia del fichero con el id recién creado.
  v_bancos jsonb := '{}';
  v_categorias jsonb := '{}';
  v_objetivos jsonb := '{}';
  v_margen bigint[] := '{}';
  v_nombre text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para restaurar una copia.' using errcode = 'P0001';
  end if;

  -- Evita que dos restauraciones simultáneas dupliquen los datos.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 0));

  -- El resto de tablas depende de estas tres, así que basta con revisarlas.
  if exists (select 1 from public.bancos where usuario_id = v_uid)
     or exists (select 1 from public.categorias where usuario_id = v_uid)
     or exists (select 1 from public.objetivos
                 where usuario_id = v_uid and (not es_fondo_emergencia or configurado)) then
    raise exception 'Solo se puede restaurar en una cuenta sin datos.' using errcode = 'P0001';
  end if;

  if (select coalesce(sum(jsonb_array_length(value)), 0) from jsonb_each(p_datos)) > 5000 then
    raise exception 'La copia supera el máximo de 5000 filas.' using errcode = 'P0001';
  end if;

  -- Los bancos se crean sin restricciones; sus permisos se aplican al final.
  for f in select value from jsonb_array_elements(coalesce(p_datos->'bancos', '[]')) loop
    insert into public.bancos (usuario_id, nombre, saldo_inicial, fecha_inicial)
    values (v_uid, f->>'nombre', (f->>'saldo_inicial')::numeric, (f->>'fecha_inicial')::date)
    returning id into v_id;
    v_bancos := v_bancos || jsonb_build_object(f->>'ref', v_id);

    -- Margen temporal para insertar el historial en cualquier orden.
    insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha)
    values (v_uid, v_id, 'ajuste', 1000000000, current_date)
    returning id into v_id;
    v_margen := v_margen || v_id;
  end loop;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'categorias', '[]')) loop
    insert into public.categorias (usuario_id, nombre, tipo)
    values (v_uid, f->>'nombre', f->>'tipo')
    returning id into v_id;
    v_categorias := v_categorias || jsonb_build_object(f->>'ref', v_id);
  end loop;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'objetivos', '[]')) loop
    v_id := null;

    -- El fondo de emergencia ya existe: se actualiza en vez de duplicarlo.
    if (f->>'es_fondo_emergencia')::boolean then
      update public.objetivos
         set cantidad_objetivo = (f->>'cantidad_objetivo')::numeric,
             fecha_objetivo = (f->>'fecha_objetivo')::date,
             configurado = (f->>'configurado')::boolean
       where usuario_id = v_uid and es_fondo_emergencia
      returning id into v_id;
    end if;

    if v_id is null then
      insert into public.objetivos
        (usuario_id, nombre, cantidad_objetivo, fecha_objetivo, es_fondo_emergencia, configurado)
      values
        (v_uid, f->>'nombre', (f->>'cantidad_objetivo')::numeric, (f->>'fecha_objetivo')::date,
         (f->>'es_fondo_emergencia')::boolean, (f->>'configurado')::boolean)
      returning id into v_id;
    end if;
    v_objetivos := v_objetivos || jsonb_build_object(f->>'ref', v_id);
  end loop;

  insert into public.presupuestos (usuario_id, categoria_id, limite, periodo)
  select v_uid, (v_categorias->>(x->>'categoria'))::bigint, (x->>'limite')::numeric, x->>'periodo'
    from jsonb_array_elements(coalesce(p_datos->'presupuestos', '[]')) as t(x);

  -- Comprobar el saldo en cada paso (con el margen) y no al confirmar.
  set constraints public.verificar_saldo_movimiento immediate;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'registros', '[]')) loop
    insert into public.registros
      (usuario_id, banco_id, categoria_id, tipo, importe, fecha, descripcion)
    values
      (v_uid, (v_bancos->>(f->>'banco'))::bigint, (v_categorias->>(f->>'categoria'))::bigint,
       f->>'tipo', (f->>'importe')::numeric, (f->>'fecha')::date, f->>'descripcion');
  end loop;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'aportaciones', '[]')) loop
    insert into public.aportaciones_objetivos
      (usuario_id, objetivo_id, banco_id, importe, fecha, descripcion)
    values
      (v_uid, (v_objetivos->>(f->>'objetivo'))::bigint, (v_bancos->>(f->>'banco'))::bigint,
       (f->>'importe')::numeric, (f->>'fecha')::date, f->>'descripcion');
  end loop;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'inversiones', '[]')) loop
    insert into public.inversiones (usuario_id, banco_id, importe, fecha, descripcion)
    values
      (v_uid, (v_bancos->>(f->>'banco'))::bigint, (f->>'importe')::numeric,
       (f->>'fecha')::date, f->>'descripcion');
  end loop;

  for f in select value from jsonb_array_elements(coalesce(p_datos->'traspasos', '[]')) loop
    insert into public.traspasos
      (usuario_id, banco_origen_id, banco_destino_id, importe, fecha, descripcion)
    values
      (v_uid, (v_bancos->>(f->>'banco'))::bigint, (v_bancos->>(f->>'banco_destino'))::bigint,
       (f->>'importe')::numeric, (f->>'fecha')::date, f->>'descripcion')
    returning id into v_traspaso;

    insert into public.movimientos_bancos
      (usuario_id, banco_id, tipo, importe, fecha, descripcion, traspaso_id)
    values
      (v_uid, (v_bancos->>(f->>'banco'))::bigint, 'traspaso_salida',
       -(f->>'importe')::numeric, (f->>'fecha')::date, f->>'descripcion', v_traspaso),
      (v_uid, (v_bancos->>(f->>'banco_destino'))::bigint, 'traspaso_entrada',
       (f->>'importe')::numeric, (f->>'fecha')::date, f->>'descripcion', v_traspaso);
  end loop;

  insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha, descripcion)
  select v_uid, (v_bancos->>(x->>'banco'))::bigint, 'ajuste', (x->>'importe')::numeric,
         (x->>'fecha')::date, x->>'descripcion'
    from jsonb_array_elements(coalesce(p_datos->'ajustes', '[]')) as t(x);

  delete from public.movimientos_bancos where id = any (v_margen);

  for f in select value from jsonb_array_elements(coalesce(p_datos->'bancos', '[]')) loop
    update public.bancos
       set permite_ingresos = (f->>'permite_ingresos')::boolean,
           permite_gastos = (f->>'permite_gastos')::boolean,
           eliminado = (f->>'eliminado')::boolean
     where id = (v_bancos->>(f->>'ref'))::bigint;
  end loop;

  -- Solo un ajuste puede dejar una cuenta en negativo.
  select b.nombre into v_nombre
    from public.bancos as b
   where b.usuario_id = v_uid
     and b.saldo_inicial + coalesce((select sum(m.importe) from public.movimientos_bancos as m
                                      where m.banco_id = b.id), 0) < 0
     and not exists (select 1 from public.movimientos_bancos as m
                      where m.banco_id = b.id and m.tipo = 'ajuste' and m.importe < 0)
   limit 1;

  if found then
    raise exception 'La copia dejaría la cuenta "%" con saldo negativo.', v_nombre
      using errcode = 'P0001';
  end if;
end $function$;

revoke all on function public.restaurar_copia(jsonb) from public, anon;
grant execute on function public.restaurar_copia(jsonb) to authenticated;