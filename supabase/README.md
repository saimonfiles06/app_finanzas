# Backend (Supabase)

Proyecto: `nfguqddkfyxmqvqdiebw`.

Esta carpeta guarda el backend como código para que se pueda revisar, versionar y reconstruir.

## Migraciones (`migrations/`)

- `20261220000000_esquema_base.sql`: instantánea completa del esquema `public` (tablas,
  restricciones, índices, funciones, triggers, vistas, RLS y permisos). Sirve para crear un
  proyecto Supabase nuevo. No se ejecuta sobre el proyecto actual, que ya lo tiene.
- `20261220000100_revocar_permisos_traspasos.sql`: quita permisos sobrantes en `traspasos`.
- `20261220000200_indices_claves_foraneas.sql`: índices compuestos para las claves foráneas.
- `20261220000300_copiar_tema_a_perfiles.sql`: copia el modo claro/oscuro antiguo a `perfiles`.

## Cómo trabajar a partir de ahora

1. Cada cambio de base de datos se escribe como un archivo nuevo en `migrations/`
   con nombre `AAAAMMDDHHMMSS_descripcion.sql`.
2. Se ejecuta en el SQL Editor de Supabase (o con `supabase db push` si se configura la CLI).
3. El archivo se sube al repositorio en el mismo commit que el cambio del frontend.

## Funciones que llama la app (RPC)

`archivar_banco`, `restaurar_banco`, `ajustar_saldo`, `ejecutar_traspaso`,
`actualizar_traspaso`, `eliminar_traspaso`.

El resto de funciones son internas (triggers y comprobaciones) y no son ejecutables por usuarios.
