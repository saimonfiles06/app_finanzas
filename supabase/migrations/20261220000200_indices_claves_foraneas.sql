-- Índices que cubren las claves foráneas compuestas (columna, usuario_id).
-- Ya están aplicados en producción. El script se puede repetir sin problema.

create index if not exists aportaciones_objetivos_banco_usuario_idx
  on public.aportaciones_objetivos (banco_id, usuario_id);
create index if not exists aportaciones_objetivos_objetivo_usuario_idx
  on public.aportaciones_objetivos (objetivo_id, usuario_id);
create index if not exists inversiones_banco_usuario_idx
  on public.inversiones (banco_id, usuario_id);
create index if not exists movimientos_bancos_banco_usuario_idx
  on public.movimientos_bancos (banco_id, usuario_id);
create index if not exists presupuestos_categoria_usuario_tipo_idx
  on public.presupuestos (categoria_id, usuario_id, tipo);
create index if not exists registros_banco_usuario_idx
  on public.registros (banco_id, usuario_id);
create index if not exists registros_categoria_usuario_tipo_idx
  on public.registros (categoria_id, usuario_id, tipo);
create index if not exists traspasos_banco_destino_usuario_idx
  on public.traspasos (banco_destino_id, usuario_id);
create index if not exists traspasos_banco_origen_usuario_idx
  on public.traspasos (banco_origen_id, usuario_id);

-- Los índices de una sola columna quedan cubiertos por los compuestos.
drop index if exists public.aportaciones_objetivos_objetivo_id_idx;
drop index if exists public.movimientos_bancos_banco_id_idx;
drop index if exists public.presupuestos_categoria_id_idx;
drop index if exists public.registros_banco_id_idx;
drop index if exists public.registros_categoria_id_idx;