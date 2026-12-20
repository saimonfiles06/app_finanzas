-- Quita permisos que sobran en traspasos (TRUNCATE, REFERENCES, TRIGGER, MAINTAIN).
-- La app solo necesita leer; las escrituras se hacen con las funciones de traspasos.
revoke all on table public.traspasos from anon, authenticated;
grant select on table public.traspasos to authenticated;