-- El modo claro/oscuro pasa a guardarse solo en public.perfiles.
-- Copia la preferencia que hubiera en los metadatos del usuario (campo antiguo).
update public.perfiles p
set preferencia_modo = 'oscuro'
from auth.users u
where u.id = p.id
  and u.raw_user_meta_data ->> 'tema' = 'dark'
  and p.preferencia_modo <> 'oscuro';