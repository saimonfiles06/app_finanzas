-- =====================================================================
-- App finanzas - Esquema base
--
-- Instantánea del esquema `public` tal y como está en producción el
-- 2026-12-20 (incluye los pasos 1 a 3 de la revisión: archivado de bancos,
-- control de saldo negativo diferido, eliminación de funciones antiguas de
-- traspasos y ajuste de saldo).
--
-- USO: sirve para reconstruir el backend en un proyecto Supabase NUEVO y
-- como documentación. NO se ejecuta sobre el proyecto actual (ya lo tiene).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------

create table public.perfiles (
  id uuid not null,
  preferencia_modo text not null default 'claro',
  fecha_registro timestamptz not null default now(),
  constraint perfiles_pkey primary key (id),
  constraint perfiles_preferencia_modo_check
    check (preferencia_modo = any (array['claro', 'oscuro']))
);

create table public.bancos (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  nombre varchar(100) not null,
  saldo_inicial numeric(12,2) not null default 0,
  fecha_inicial date not null,
  permite_ingresos boolean not null default true,
  permite_gastos boolean not null default true,
  eliminado boolean not null default false,
  fecha_creacion timestamptz not null default now(),
  constraint bancos_pkey primary key (id),
  constraint bancos_id_usuario_id_key unique (id, usuario_id),
  constraint bancos_nombre_check check (btrim(nombre::text) <> ''),
  constraint bancos_saldo_inicial_no_negativo check (saldo_inicial >= 0)
);

create table public.categorias (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  nombre varchar(100) not null,
  tipo text not null,
  fecha_creacion timestamptz not null default now(),
  constraint categorias_pkey primary key (id),
  constraint categorias_id_usuario_id_tipo_key unique (id, usuario_id, tipo),
  constraint categorias_nombre_check check (btrim(nombre::text) <> ''),
  constraint categorias_tipo_check
    check (tipo = any (array['ingreso', 'gasto']))
);

create table public.objetivos (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  nombre varchar(100) not null,
  cantidad_objetivo numeric(12,2) not null,
  fecha_objetivo date,
  saldo_actual numeric(12,2) not null default 0,
  fecha_saldo date not null default current_date,
  es_fondo_emergencia boolean not null default false,
  configurado boolean not null default true,
  fecha_creacion timestamptz not null default now(),
  constraint objetivos_pkey primary key (id),
  constraint objetivos_id_usuario_id_key unique (id, usuario_id),
  constraint objetivos_cantidad_objetivo_check check (cantidad_objetivo >= 0),
  constraint objetivos_check check (not configurado or cantidad_objetivo > 0),
  constraint objetivos_check1
    check (not es_fondo_emergencia or nombre::text = 'Fondo de emergencia'),
  constraint objetivos_nombre_check check (btrim(nombre::text) <> '')
);

create table public.presupuestos (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  categoria_id bigint not null,
  tipo text not null default 'gasto',
  limite numeric(12,2) not null,
  periodo text not null,
  fecha_creacion timestamptz not null default now(),
  constraint presupuestos_pkey primary key (id),
  constraint presupuestos_usuario_id_categoria_id_periodo_key
    unique (usuario_id, categoria_id, periodo),
  constraint presupuestos_limite_check check (limite > 0),
  constraint presupuestos_periodo_check
    check (periodo = any (array['mensual', 'anual'])),
  constraint presupuestos_tipo_check check (tipo = 'gasto')
);

create table public.registros (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  banco_id bigint not null,
  categoria_id bigint not null,
  tipo text not null,
  importe numeric(12,2) not null,
  fecha date not null,
  descripcion varchar(255),
  fecha_creacion timestamptz not null default now(),
  constraint registros_pkey primary key (id),
  constraint registros_importe_check check (importe > 0),
  constraint registros_tipo_check
    check (tipo = any (array['ingreso', 'gasto']))
);

create table public.aportaciones_objetivos (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  objetivo_id bigint not null,
  banco_id bigint not null,
  importe numeric(12,2) not null,
  fecha date not null,
  descripcion varchar(255),
  fecha_creacion timestamptz not null default now(),
  constraint aportaciones_objetivos_pkey primary key (id),
  constraint aportaciones_objetivos_importe_check check (importe > 0)
);

create table public.inversiones (
  id bigint generated always as identity not null,
  usuario_id uuid not null default auth.uid(),
  banco_id bigint not null,
  importe numeric(12,2) not null,
  fecha date not null,
  descripcion varchar(255),
  fecha_creacion timestamptz not null default now(),
  constraint inversiones_pkey primary key (id),
  constraint inversiones_importe_check check (importe > 0)
);

create table public.traspasos (
  id uuid not null default gen_random_uuid(),
  usuario_id uuid not null default auth.uid(),
  banco_origen_id bigint not null,
  banco_destino_id bigint not null,
  importe numeric(12,2) not null,
  fecha date not null,
  descripcion varchar(250),
  fecha_creacion timestamptz not null default now(),
  constraint traspasos_pkey primary key (id),
  constraint traspasos_bancos_distintos check (banco_origen_id <> banco_destino_id),
  constraint traspasos_importe_positivo check (importe > 0)
);

create table public.movimientos_bancos (
  id bigint generated always as identity not null,
  usuario_id uuid not null,
  banco_id bigint not null,
  tipo text not null,
  importe numeric(12,2) not null,
  fecha date not null,
  descripcion varchar(255),
  registro_id bigint,
  aportacion_id bigint,
  inversion_id bigint,
  traspaso_id uuid,
  fecha_creacion timestamptz not null default now(),
  constraint movimientos_bancos_pkey primary key (id),
  constraint movimientos_bancos_aportacion_id_key unique (aportacion_id),
  constraint movimientos_bancos_inversion_id_key unique (inversion_id),
  constraint movimientos_bancos_registro_id_key unique (registro_id),
  constraint movimientos_bancos_check check (
    case
      when tipo = any (array['gasto', 'traspaso_salida']) then importe < 0
      when tipo = any (array['ingreso', 'traspaso_entrada']) then importe > 0
      else importe <> 0
    end
  ),
  constraint movimientos_bancos_tipo_check check (
    tipo = any (array['ingreso', 'gasto', 'traspaso_entrada', 'traspaso_salida', 'ajuste'])
  )
);


-- ---------------------------------------------------------------------
-- 2. Claves foráneas
-- ---------------------------------------------------------------------

alter table public.perfiles
  add constraint perfiles_id_fkey
  foreign key (id) references auth.users (id) on delete cascade;

alter table public.bancos
  add constraint bancos_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;

alter table public.categorias
  add constraint categorias_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;

alter table public.objetivos
  add constraint objetivos_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;

alter table public.presupuestos
  add constraint presupuestos_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.presupuestos
  add constraint presupuestos_categoria_id_usuario_id_tipo_fkey
  foreign key (categoria_id, usuario_id, tipo)
  references public.categorias (id, usuario_id, tipo) on delete cascade;

alter table public.registros
  add constraint registros_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.registros
  add constraint registros_banco_id_usuario_id_fkey
  foreign key (banco_id, usuario_id) references public.bancos (id, usuario_id);
alter table public.registros
  add constraint registros_categoria_id_usuario_id_tipo_fkey
  foreign key (categoria_id, usuario_id, tipo)
  references public.categorias (id, usuario_id, tipo);

alter table public.aportaciones_objetivos
  add constraint aportaciones_objetivos_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.aportaciones_objetivos
  add constraint aportaciones_objetivos_banco_id_usuario_id_fkey
  foreign key (banco_id, usuario_id) references public.bancos (id, usuario_id);
alter table public.aportaciones_objetivos
  add constraint aportaciones_objetivos_objetivo_id_usuario_id_fkey
  foreign key (objetivo_id, usuario_id) references public.objetivos (id, usuario_id);

alter table public.inversiones
  add constraint inversiones_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.inversiones
  add constraint inversiones_banco_id_usuario_id_fkey
  foreign key (banco_id, usuario_id) references public.bancos (id, usuario_id);

alter table public.traspasos
  add constraint traspasos_usuario_fk
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.traspasos
  add constraint traspasos_banco_origen_fk
  foreign key (banco_origen_id, usuario_id) references public.bancos (id, usuario_id);
alter table public.traspasos
  add constraint traspasos_banco_destino_fk
  foreign key (banco_destino_id, usuario_id) references public.bancos (id, usuario_id);

alter table public.movimientos_bancos
  add constraint movimientos_bancos_usuario_id_fkey
  foreign key (usuario_id) references auth.users (id) on delete cascade;
alter table public.movimientos_bancos
  add constraint movimientos_bancos_banco_id_usuario_id_fkey
  foreign key (banco_id, usuario_id) references public.bancos (id, usuario_id);
alter table public.movimientos_bancos
  add constraint movimientos_bancos_registro_id_fkey
  foreign key (registro_id) references public.registros (id) on delete cascade;
alter table public.movimientos_bancos
  add constraint movimientos_bancos_aportacion_id_fkey
  foreign key (aportacion_id) references public.aportaciones_objetivos (id) on delete cascade;
alter table public.movimientos_bancos
  add constraint movimientos_bancos_inversion_id_fkey
  foreign key (inversion_id) references public.inversiones (id) on delete cascade;
alter table public.movimientos_bancos
  add constraint movimientos_bancos_traspaso_fk
  foreign key (traspaso_id) references public.traspasos (id) on delete cascade;


-- ---------------------------------------------------------------------
-- 3. Índices
-- ---------------------------------------------------------------------

create index aportaciones_objetivos_objetivo_id_idx on public.aportaciones_objetivos (objetivo_id);
create index aportaciones_objetivos_usuario_id_fecha_idx on public.aportaciones_objetivos (usuario_id, fecha);
create index bancos_usuario_id_idx on public.bancos (usuario_id);
create unique index categorias_nombre_unico on public.categorias (usuario_id, tipo, lower(nombre::text));
create index inversiones_usuario_id_fecha_idx on public.inversiones (usuario_id, fecha);
create index movimientos_bancos_banco_id_idx on public.movimientos_bancos (banco_id);
create index movimientos_bancos_traspaso_id_idx on public.movimientos_bancos (traspaso_id);
create index movimientos_bancos_usuario_id_fecha_idx on public.movimientos_bancos (usuario_id, fecha);
create index objetivos_usuario_id_idx on public.objetivos (usuario_id);
create unique index un_fondo_por_usuario on public.objetivos (usuario_id) where es_fondo_emergencia;
create index presupuestos_categoria_id_idx on public.presupuestos (categoria_id);
create index registros_banco_id_idx on public.registros (banco_id);
create index registros_categoria_id_idx on public.registros (categoria_id);
create index registros_usuario_id_fecha_idx on public.registros (usuario_id, fecha);
create index traspasos_usuario_id_idx on public.traspasos (usuario_id);


-- ---------------------------------------------------------------------
-- 4. Funciones
-- ---------------------------------------------------------------------

-- Crea el perfil y el fondo de emergencia al registrarse un usuario.
create or replace function public.al_crear_usuario()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  insert into public.perfiles (id) values (new.id);
  insert into public.objetivos (usuario_id, nombre, cantidad_objetivo, es_fondo_emergencia, configurado)
  values (new.id, 'Fondo de emergencia', 0, true, false);
  return new;
end $function$;

-- Bloquea el banco y devuelve su saldo (solo bancos activos del usuario).
create or replace function public.saldo_bloqueado(p_banco bigint)
returns numeric
language plpgsql
security definer
set search_path to ''
as $function$
declare v numeric;
begin
  select saldo_inicial into v from public.bancos
   where id = p_banco and usuario_id = auth.uid() and not eliminado for update;
  if not found then raise exception 'La cuenta seleccionada no existe.'; end if;
  return v + coalesce((select sum(importe) from public.movimientos_bancos where banco_id = p_banco), 0);
end $function$;

-- Comprueba (con bloqueo) que un banco no queda con saldo negativo.
create or replace function public.comprobar_saldo_banco(p_banco bigint)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_nombre text;
  v_saldo numeric;
begin
  -- Bloquear el banco para que dos operaciones simultáneas
  -- no se salten la comprobación.
  select b.nombre, b.saldo_inicial
    into v_nombre, v_saldo
    from public.bancos as b
   where b.id = p_banco
     for update;

  -- El banco ya no existe (por ejemplo, al borrar el usuario).
  if not found then
    return;
  end if;

  v_saldo := v_saldo + coalesce(
    (select sum(m.importe)
       from public.movimientos_bancos as m
      where m.banco_id = p_banco),
    0
  );

  if v_saldo < 0 then
    raise exception using
      errcode = 'P0001',
      message = format(
        'Esta operación dejaría la cuenta "%s" con saldo negativo.',
        v_nombre
      );
  end if;
end;
$function$;

-- Trigger diferido: revisa el saldo al cambiar movimientos.
create or replace function public.verificar_saldo_movimiento()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  -- Se borra o cambia un movimiento positivo: el banco pierde saldo.
  if tg_op in ('UPDATE', 'DELETE')
     and old.tipo <> 'ajuste'
     and old.importe > 0 then
    perform public.comprobar_saldo_banco(old.banco_id);
  end if;

  -- Se crea o cambia un movimiento negativo: el banco pierde saldo.
  if tg_op in ('INSERT', 'UPDATE')
     and new.tipo <> 'ajuste'
     and new.importe < 0 then
    perform public.comprobar_saldo_banco(new.banco_id);
  end if;

  return null;
end;
$function$;

-- Trigger diferido: revisa el saldo al bajar el saldo inicial.
create or replace function public.verificar_saldo_inicial()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if new.saldo_inicial < old.saldo_inicial then
    perform public.comprobar_saldo_banco(new.id);
  end if;

  return null;
end;
$function$;

-- Trigger BEFORE: valida banco activo, permisos y saldo suficiente.
create or replace function public.validar_movimiento()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
DECLARE
    v_banco public.bancos%ROWTYPE;
    v_saldo_actual NUMERIC(12,2);
    v_saldo_resultante NUMERIC(12,2);
BEGIN
    -- Bloquear la cuenta mientras se valida el movimiento.
    SELECT b.*
    INTO v_banco
    FROM public.bancos AS b
    WHERE b.id = NEW.banco_id
      AND b.usuario_id = NEW.usuario_id
    FOR UPDATE;

    -- Comprobar que la cuenta existe y está activa.
    IF NOT FOUND OR v_banco.eliminado THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'La cuenta seleccionada no existe o está eliminada.';
    END IF;

    -- Comprobar permisos de gastos.
    IF NEW.tipo IN ('gasto', 'traspaso_salida')
       AND NOT v_banco.permite_gastos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'La cuenta no permite realizar gastos o traspasos de salida.';
    END IF;

    -- Comprobar permisos de ingresos.
    IF NEW.tipo IN ('ingreso', 'traspaso_entrada')
       AND NOT v_banco.permite_ingresos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'La cuenta no permite recibir ingresos o traspasos.';
    END IF;

    -- Calcular el saldo actual excluyendo el movimiento
    -- que se está modificando, si se trata de un UPDATE.
    SELECT
        v_banco.saldo_inicial + COALESCE(SUM(m.importe), 0)
    INTO v_saldo_actual
    FROM public.movimientos_bancos AS m
    WHERE m.banco_id = NEW.banco_id
      AND m.usuario_id = NEW.usuario_id
      AND (
          TG_OP <> 'UPDATE'
          OR m.id <> NEW.id
      );

    -- Calcular el saldo después de aplicar el movimiento.
    v_saldo_resultante := v_saldo_actual + NEW.importe;

    -- Impedir que gastos y salidas de traspasos
    -- dejen la cuenta con saldo negativo.
    IF NEW.tipo IN ('gasto', 'traspaso_salida')
       AND v_saldo_resultante < 0 THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'Saldo insuficiente. No puedes realizar esta operación porque dejaría la cuenta con saldo negativo.';
    END IF;

    -- Los ajustes pueden dejar el saldo en negativo.
    RETURN NEW;
END;
$function$;

-- Mantiene movimientos_bancos al crear o editar un registro.
create or replace function public.sincronizar_registro()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare v numeric(12,2) := case when new.tipo = 'gasto' then -new.importe else new.importe end;
begin
  if tg_op = 'INSERT' then
    insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha, descripcion, registro_id)
    values (new.usuario_id, new.banco_id, new.tipo, v, new.fecha, new.descripcion, new.id);
  else
    update public.movimientos_bancos
       set banco_id = new.banco_id, tipo = new.tipo, importe = v, fecha = new.fecha, descripcion = new.descripcion
     where registro_id = new.id;
  end if;
  return null;
end $function$;

-- Mantiene el saldo del objetivo y movimientos_bancos con las aportaciones.
create or replace function public.sincronizar_aportacion()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if tg_op <> 'INSERT' then
    update public.objetivos set saldo_actual = saldo_actual - old.importe where id = old.objetivo_id;
  end if;
  if tg_op = 'DELETE' then return null; end if;
  update public.objetivos set saldo_actual = saldo_actual + new.importe, fecha_saldo = new.fecha
   where id = new.objetivo_id;
  if tg_op = 'INSERT' then
    insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha, descripcion, aportacion_id)
    values (new.usuario_id, new.banco_id, 'gasto', -new.importe, new.fecha,
            coalesce(new.descripcion, 'Aportación a objetivo'), new.id);
  else
    update public.movimientos_bancos
       set banco_id = new.banco_id, importe = -new.importe, fecha = new.fecha,
           descripcion = coalesce(new.descripcion, 'Aportación a objetivo')
     where aportacion_id = new.id;
  end if;
  return null;
end $function$;

-- Mantiene movimientos_bancos al crear o editar una inversión.
create or replace function public.sincronizar_inversion()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if tg_op = 'INSERT' then
    insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha, descripcion, inversion_id)
    values (new.usuario_id, new.banco_id, 'gasto', -new.importe, new.fecha,
            coalesce(new.descripcion, 'Inversión'), new.id);
  else
    update public.movimientos_bancos
       set banco_id = new.banco_id, importe = -new.importe, fecha = new.fecha,
           descripcion = coalesce(new.descripcion, 'Inversión')
     where inversion_id = new.id;
  end if;
  return null;
end $function$;

-- RPC: archivar un banco (solo con saldo 0).
create or replace function public.archivar_banco(p_banco bigint)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if public.saldo_bloqueado(p_banco) <> 0 then
    raise exception 'No puedes eliminar una cuenta con saldo distinto de 0.';
  end if;
  update public.bancos set eliminado = true where id = p_banco and usuario_id = auth.uid();
end $function$;

-- RPC: restaurar un banco archivado.
create or replace function public.restaurar_banco(p_banco bigint)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  update public.bancos
     set eliminado = false
   where id = p_banco
     and usuario_id = auth.uid()
     and eliminado;

  if not found then
    raise exception 'No se ha encontrado el banco archivado.';
  end if;
end
$function$;

-- RPC: ajustar el saldo de un banco al saldo real.
create or replace function public.ajustar_saldo(
  p_banco bigint,
  p_saldo_real numeric,
  p_fecha date,
  p_motivo text default null
)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_dif numeric;
  v_motivo text := coalesce(nullif(btrim(p_motivo), ''), 'Ajuste de saldo');
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para ajustar el saldo.' using errcode = 'P0001';
  end if;

  if p_saldo_real is null or p_fecha is null then
    raise exception 'Indica el saldo real y la fecha del ajuste.' using errcode = 'P0001';
  end if;

  if p_saldo_real <> round(p_saldo_real, 2) then
    raise exception 'El saldo real no puede tener más de 2 decimales.' using errcode = 'P0001';
  end if;

  if char_length(v_motivo) > 255 then
    raise exception 'El motivo no puede superar los 255 caracteres.' using errcode = 'P0001';
  end if;

  v_dif := round(p_saldo_real - public.saldo_bloqueado(p_banco), 2);

  if v_dif <> 0 then
    insert into public.movimientos_bancos (usuario_id, banco_id, tipo, importe, fecha, descripcion)
    values (auth.uid(), p_banco, 'ajuste', v_dif, p_fecha, v_motivo);
  end if;
end $function$;

-- RPC: crear un traspaso entre dos bancos.
create or replace function public.ejecutar_traspaso(
  p_banco_origen_id bigint,
  p_banco_destino_id bigint,
  p_importe numeric,
  p_fecha date,
  p_descripcion varchar default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
DECLARE
    v_usuario_id UUID;
    v_traspaso_id UUID;
    v_banco_origen public.bancos%ROWTYPE;
    v_banco_destino public.bancos%ROWTYPE;
    v_saldo_origen NUMERIC(12,2);
BEGIN
    -- Identificar al usuario autenticado.
    v_usuario_id := auth.uid();

    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = '42501',
                  MESSAGE = 'Debes iniciar sesión para realizar un traspaso.';
    END IF;

    -- Validar los datos.
    IF p_banco_origen_id IS NULL
       OR p_banco_destino_id IS NULL
       OR p_banco_origen_id = p_banco_destino_id THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'Selecciona dos bancos diferentes.';
    END IF;

    IF p_importe IS NULL
       OR p_importe <= 0
       OR p_importe <> ROUND(p_importe, 2) THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El importe debe ser positivo y tener como máximo dos decimales.';
    END IF;

    IF p_fecha IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'La fecha del traspaso es obligatoria.';
    END IF;

    -- Bloquear ambas cuentas siempre en orden ascendente de ID.
    -- Esto reduce el riesgo de bloqueos cruzados.
    PERFORM b.id
    FROM public.bancos AS b
    WHERE b.id IN (p_banco_origen_id, p_banco_destino_id)
      AND b.usuario_id = v_usuario_id
    ORDER BY b.id
    FOR UPDATE;

    -- Recuperar y validar el banco de origen.
    SELECT b.*
    INTO v_banco_origen
    FROM public.bancos AS b
    WHERE b.id = p_banco_origen_id
      AND b.usuario_id = v_usuario_id;

    IF NOT FOUND OR v_banco_origen.eliminado THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de origen no existe o está eliminado.';
    END IF;

    -- Recuperar y validar el banco de destino.
    SELECT b.*
    INTO v_banco_destino
    FROM public.bancos AS b
    WHERE b.id = p_banco_destino_id
      AND b.usuario_id = v_usuario_id;

    IF NOT FOUND OR v_banco_destino.eliminado THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de destino no existe o está eliminado.';
    END IF;

    -- Comprobar los permisos de las cuentas.
    IF NOT v_banco_origen.permite_gastos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de origen no permite realizar traspasos de salida.';
    END IF;

    IF NOT v_banco_destino.permite_ingresos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de destino no permite recibir traspasos.';
    END IF;

    -- Calcular el saldo real de origen.
    SELECT
        v_banco_origen.saldo_inicial + COALESCE(SUM(m.importe), 0)
    INTO v_saldo_origen
    FROM public.movimientos_bancos AS m
    WHERE m.banco_id = p_banco_origen_id
      AND m.usuario_id = v_usuario_id;

    IF v_saldo_origen < p_importe THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'Saldo insuficiente en el banco de origen.';
    END IF;

    -- Crear el registro principal del traspaso.
    INSERT INTO public.traspasos (
        usuario_id,
        banco_origen_id,
        banco_destino_id,
        importe,
        fecha,
        descripcion
    )
    VALUES (
        v_usuario_id,
        p_banco_origen_id,
        p_banco_destino_id,
        p_importe,
        p_fecha,
        NULLIF(TRIM(p_descripcion), '')
    )
    RETURNING id INTO v_traspaso_id;

    -- Registrar la salida del banco de origen.
    INSERT INTO public.movimientos_bancos (
        usuario_id,
        banco_id,
        tipo,
        importe,
        fecha,
        descripcion,
        traspaso_id
    )
    VALUES (
        v_usuario_id,
        p_banco_origen_id,
        'traspaso_salida',
        -p_importe,
        p_fecha,
        NULLIF(TRIM(p_descripcion), ''),
        v_traspaso_id
    );

    -- Registrar la entrada en el banco de destino.
    INSERT INTO public.movimientos_bancos (
        usuario_id,
        banco_id,
        tipo,
        importe,
        fecha,
        descripcion,
        traspaso_id
    )
    VALUES (
        v_usuario_id,
        p_banco_destino_id,
        'traspaso_entrada',
        p_importe,
        p_fecha,
        NULLIF(TRIM(p_descripcion), ''),
        v_traspaso_id
    );

    RETURN v_traspaso_id;
END;
$function$;

-- RPC: editar un traspaso (recrea sus dos movimientos).
create or replace function public.actualizar_traspaso(
  p_traspaso_id uuid,
  p_banco_origen_id bigint,
  p_banco_destino_id bigint,
  p_importe numeric,
  p_fecha date,
  p_descripcion varchar default null
)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
DECLARE
    v_usuario_id UUID;
    v_traspaso public.traspasos%ROWTYPE;
    v_banco_origen public.bancos%ROWTYPE;
    v_banco_destino public.bancos%ROWTYPE;
    v_movimientos_eliminados INTEGER;
BEGIN
    -- Identificar al usuario autenticado.
    v_usuario_id := auth.uid();

    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = '42501',
                  MESSAGE = 'Debes iniciar sesión para editar un traspaso.';
    END IF;

    -- Validar los datos recibidos.
    IF p_traspaso_id IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El traspaso seleccionado no es válido.';
    END IF;

    IF p_banco_origen_id IS NULL
       OR p_banco_destino_id IS NULL
       OR p_banco_origen_id = p_banco_destino_id THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'Selecciona dos bancos diferentes.';
    END IF;

    IF p_importe IS NULL
       OR p_importe <= 0
       OR p_importe <> ROUND(p_importe, 2) THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El importe debe ser positivo y tener como máximo dos decimales.';
    END IF;

    IF p_fecha IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'La fecha del traspaso es obligatoria.';
    END IF;

    -- Bloquear el traspaso para evitar modificaciones simultáneas.
    SELECT t.*
    INTO v_traspaso
    FROM public.traspasos AS t
    WHERE t.id = p_traspaso_id
      AND t.usuario_id = v_usuario_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El traspaso no existe o no tienes permiso para modificarlo.';
    END IF;

    -- Bloquear todos los bancos implicados en orden ascendente.
    PERFORM b.id
    FROM public.bancos AS b
    WHERE b.id IN (
        v_traspaso.banco_origen_id,
        v_traspaso.banco_destino_id,
        p_banco_origen_id,
        p_banco_destino_id
    )
      AND b.usuario_id = v_usuario_id
    ORDER BY b.id
    FOR UPDATE;

    -- Validar el nuevo banco de origen.
    SELECT b.*
    INTO v_banco_origen
    FROM public.bancos AS b
    WHERE b.id = p_banco_origen_id
      AND b.usuario_id = v_usuario_id;

    IF NOT FOUND OR v_banco_origen.eliminado THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de origen no existe o está eliminado.';
    END IF;

    -- Validar el nuevo banco de destino.
    SELECT b.*
    INTO v_banco_destino
    FROM public.bancos AS b
    WHERE b.id = p_banco_destino_id
      AND b.usuario_id = v_usuario_id;

    IF NOT FOUND OR v_banco_destino.eliminado THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de destino no existe o está eliminado.';
    END IF;

    -- Comprobar los permisos de las cuentas.
    IF NOT v_banco_origen.permite_gastos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de origen no permite realizar traspasos de salida.';
    END IF;

    IF NOT v_banco_destino.permite_ingresos THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El banco de destino no permite recibir traspasos.';
    END IF;

    -- Eliminar los dos movimientos anteriores.
    DELETE FROM public.movimientos_bancos
    WHERE traspaso_id = p_traspaso_id
      AND usuario_id = v_usuario_id;

    GET DIAGNOSTICS v_movimientos_eliminados = ROW_COUNT;

    IF v_movimientos_eliminados <> 2 THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'No se han encontrado los dos movimientos asociados al traspaso.';
    END IF;

    -- Registrar la nueva salida.
    -- El trigger validar_movimiento comprobará el saldo disponible.
    INSERT INTO public.movimientos_bancos (
        usuario_id,
        banco_id,
        tipo,
        importe,
        fecha,
        descripcion,
        traspaso_id
    )
    VALUES (
        v_usuario_id,
        p_banco_origen_id,
        'traspaso_salida',
        -p_importe,
        p_fecha,
        NULLIF(TRIM(p_descripcion), ''),
        p_traspaso_id
    );

    -- Registrar la nueva entrada.
    INSERT INTO public.movimientos_bancos (
        usuario_id,
        banco_id,
        tipo,
        importe,
        fecha,
        descripcion,
        traspaso_id
    )
    VALUES (
        v_usuario_id,
        p_banco_destino_id,
        'traspaso_entrada',
        p_importe,
        p_fecha,
        NULLIF(TRIM(p_descripcion), ''),
        p_traspaso_id
    );

    -- Actualizar el registro principal.
    UPDATE public.traspasos
    SET
        banco_origen_id = p_banco_origen_id,
        banco_destino_id = p_banco_destino_id,
        importe = p_importe,
        fecha = p_fecha,
        descripcion = NULLIF(TRIM(p_descripcion), '')
    WHERE id = p_traspaso_id
      AND usuario_id = v_usuario_id;

    RETURN p_traspaso_id;
END;
$function$;

-- RPC: eliminar un traspaso (sus movimientos caen en cascada).
create or replace function public.eliminar_traspaso(p_traspaso_id uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
DECLARE
    v_usuario_id UUID;
    v_traspaso public.traspasos%ROWTYPE;
BEGIN
    v_usuario_id := auth.uid();

    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = '42501',
                  MESSAGE = 'Debes iniciar sesión para eliminar un traspaso.';
    END IF;

    IF p_traspaso_id IS NULL THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El traspaso seleccionado no es válido.';
    END IF;

    SELECT t.*
    INTO v_traspaso
    FROM public.traspasos AS t
    WHERE t.id = p_traspaso_id
      AND t.usuario_id = v_usuario_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            USING ERRCODE = 'P0001',
                  MESSAGE = 'El traspaso no existe o no tienes permiso para eliminarlo.';
    END IF;

    PERFORM b.id
    FROM public.bancos AS b
    WHERE b.id IN (
        v_traspaso.banco_origen_id,
        v_traspaso.banco_destino_id
    )
      AND b.usuario_id = v_usuario_id
    ORDER BY b.id
    FOR UPDATE;

    DELETE FROM public.traspasos
    WHERE id = p_traspaso_id
      AND usuario_id = v_usuario_id;

    RETURN p_traspaso_id;
END;
$function$;


-- ---------------------------------------------------------------------
-- 5. Triggers
-- ---------------------------------------------------------------------

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.al_crear_usuario();

create trigger sincronizar_registro
  after insert or update on public.registros
  for each row execute function public.sincronizar_registro();

create trigger sincronizar_aportacion
  after insert or update or delete on public.aportaciones_objetivos
  for each row execute function public.sincronizar_aportacion();

create trigger sincronizar_inversion
  after insert or update on public.inversiones
  for each row execute function public.sincronizar_inversion();

create trigger validar_movimiento
  before insert or update on public.movimientos_bancos
  for each row execute function public.validar_movimiento();

create constraint trigger verificar_saldo_movimiento
  after insert or update or delete on public.movimientos_bancos
  deferrable initially deferred
  for each row execute function public.verificar_saldo_movimiento();

create constraint trigger verificar_saldo_inicial
  after update of saldo_inicial on public.bancos
  deferrable initially deferred
  for each row execute function public.verificar_saldo_inicial();


-- ---------------------------------------------------------------------
-- 6. Vistas (con los permisos de quien consulta, para respetar RLS)
-- ---------------------------------------------------------------------

create view public.v_saldos_bancos
with (security_invoker = true) as
select
  b.id,
  b.nombre,
  b.saldo_inicial,
  b.fecha_inicial,
  b.permite_ingresos,
  b.permite_gastos,
  b.eliminado,
  b.saldo_inicial + coalesce(sum(m.importe), 0::numeric) as saldo_actual
from public.bancos b
left join public.movimientos_bancos m on m.banco_id = b.id
group by b.id;

create view public.v_presupuestos
with (security_invoker = true) as
select
  p.id,
  p.categoria_id,
  c.nombre as categoria,
  p.limite,
  p.periodo,
  coalesce(sum(r.importe), 0::numeric) as gastado
from public.presupuestos p
join public.categorias c on c.id = p.categoria_id
cross join lateral (
  select (date_trunc(
    case p.periodo when 'mensual' then 'month' else 'year' end,
    now() at time zone 'Europe/Madrid'
  ))::date as inicio
) d
left join public.registros r
  on r.categoria_id = p.categoria_id
 and r.tipo = 'gasto'
 and r.fecha >= d.inicio
 and r.fecha < (d.inicio + case p.periodo when 'mensual' then interval '1 mon' else interval '1 year' end)::date
group by p.id, c.nombre;

create view public.v_operaciones
with (security_invoker = true) as
select
  r.id::text as id,
  'registro'::text as origen,
  r.tipo,
  c.nombre::text as concepto,
  r.importe,
  r.fecha,
  r.banco_id as banco_origen_id,
  b.nombre as cuenta_origen,
  null::bigint as banco_destino_id,
  null::varchar as cuenta_destino,
  r.descripcion as observaciones,
  r.categoria_id,
  null::bigint as objetivo_id
from public.registros r
join public.categorias c on c.id = r.categoria_id
join public.bancos b on b.id = r.banco_id
union all
select
  a.id::text,
  'ahorro'::text,
  'ahorro'::text,
  o.nombre::text,
  a.importe,
  a.fecha,
  a.banco_id,
  b.nombre,
  null::bigint,
  null::varchar,
  a.descripcion,
  null::bigint,
  a.objetivo_id
from public.aportaciones_objetivos a
join public.objetivos o on o.id = a.objetivo_id
join public.bancos b on b.id = a.banco_id
union all
select
  i.id::text,
  'inversion'::text,
  'inversion'::text,
  'Inversión'::text,
  i.importe,
  i.fecha,
  i.banco_id,
  b.nombre,
  null::bigint,
  null::varchar,
  i.descripcion,
  null::bigint,
  null::bigint
from public.inversiones i
join public.bancos b on b.id = i.banco_id
union all
select
  s.traspaso_id::text,
  'traspaso'::text,
  'traspaso'::text,
  'Traspaso'::text,
  - s.importe,
  s.fecha,
  s.banco_id,
  bo.nombre,
  e.banco_id,
  bd.nombre,
  s.descripcion,
  null::bigint,
  null::bigint
from public.movimientos_bancos s
join public.movimientos_bancos e
  on e.traspaso_id = s.traspaso_id and e.tipo = 'traspaso_entrada'
join public.bancos bo on bo.id = s.banco_id
join public.bancos bd on bd.id = e.banco_id
where s.tipo = 'traspaso_salida';

create view public.v_resumen_diario
with (security_invoker = true) as
select
  fecha,
  tipo,
  categoria_id,
  concepto,
  sum(importe) as importe,
  count(*) as registros
from public.v_operaciones
group by fecha, tipo, categoria_id, concepto;


-- ---------------------------------------------------------------------
-- 7. Seguridad a nivel de fila (RLS)
-- ---------------------------------------------------------------------

alter table public.perfiles enable row level security;
alter table public.bancos enable row level security;
alter table public.categorias enable row level security;
alter table public.objetivos enable row level security;
alter table public.presupuestos enable row level security;
alter table public.registros enable row level security;
alter table public.aportaciones_objetivos enable row level security;
alter table public.inversiones enable row level security;
alter table public.traspasos enable row level security;
alter table public.movimientos_bancos enable row level security;

create policy propio on public.bancos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy propio on public.categorias
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy propio on public.objetivos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy no_borrar_fondo on public.objetivos
  as restrictive
  for delete to authenticated
  using (not es_fondo_emergencia);

create policy propio on public.presupuestos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy propio on public.registros
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy propio on public.aportaciones_objetivos
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy propio on public.inversiones
  for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

create policy ver on public.movimientos_bancos
  for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy traspasos_propio on public.traspasos
  for select to authenticated
  using (usuario_id = (select auth.uid()));

create policy ver on public.perfiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy editar on public.perfiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- 8. Permisos
--    Se parte de cero (Supabase concede todo por defecto) y se concede
--    solo lo que la app necesita. service_role no se toca.
-- ---------------------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;

grant select on public.perfiles to authenticated;
grant update (preferencia_modo) on public.perfiles to authenticated;

grant select, insert on public.bancos to authenticated;
grant update (nombre, saldo_inicial, fecha_inicial, permite_ingresos, permite_gastos)
  on public.bancos to authenticated;

grant select, delete on public.categorias to authenticated;
grant insert (nombre, tipo), update (nombre, tipo) on public.categorias to authenticated;

grant select, delete on public.registros to authenticated;
grant insert (banco_id, categoria_id, tipo, importe, fecha, descripcion),
      update (banco_id, categoria_id, tipo, importe, fecha, descripcion)
  on public.registros to authenticated;

grant select, insert, update, delete on public.objetivos to authenticated;
grant select, insert, update, delete on public.presupuestos to authenticated;
grant select, insert, update, delete on public.aportaciones_objetivos to authenticated;
grant select, insert, update, delete on public.inversiones to authenticated;

grant select on public.movimientos_bancos to authenticated;
grant select on public.traspasos to authenticated;

grant select on public.v_saldos_bancos to authenticated;
grant select on public.v_presupuestos to authenticated;
grant select on public.v_operaciones to authenticated;
grant select on public.v_resumen_diario to authenticated;

-- Funciones: solo las RPC de la app son ejecutables por usuarios.
revoke all on all functions in schema public from public, anon, authenticated;

grant execute on function public.archivar_banco(bigint) to authenticated;
grant execute on function public.restaurar_banco(bigint) to authenticated;
grant execute on function public.ajustar_saldo(bigint, numeric, date, text) to authenticated;
grant execute on function public.ejecutar_traspaso(bigint, bigint, numeric, date, varchar) to authenticated;
grant execute on function public.actualizar_traspaso(uuid, bigint, bigint, numeric, date, varchar) to authenticated;
grant execute on function public.eliminar_traspaso(uuid) to authenticated;