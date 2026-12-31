import { createClient } from '@supabase/supabase-js'
import { marcarSiEsRecuperacion } from './recuperacion'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !clave) {
  throw new Error(
    'Faltan las variables de entorno VITE_SUPABASE_URL y/o VITE_SUPABASE_PUBLISHABLE_KEY.'
  )
}

// Hay que leer la URL antes de crear el cliente: al arrancar, Supabase
// consume el enlace del correo y borra sus parámetros de la barra de direcciones.
marcarSiEsRecuperacion()

export const supabase = createClient(url, clave)