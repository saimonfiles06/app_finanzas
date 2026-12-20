import { supabase } from '../lib/supabase'

// En la base de datos el modo se guarda en español; en la interfaz, en inglés.
const A_INTERFAZ = { claro: 'light', oscuro: 'dark' }
const A_BASE_DE_DATOS = { light: 'claro', dark: 'oscuro' }

// Devuelve 'light' o 'dark'. Si algo falla, usa el modo claro.
export async function obtenerTema() {
  const { data, error } = await supabase
    .from('perfiles')
    .select('preferencia_modo')
    .maybeSingle()

  if (error) {
    console.error('Error al leer el tema:', error)
    return 'light'
  }

  return A_INTERFAZ[data?.preferencia_modo] ?? 'light'
}

export async function guardarTema(tema) {
  const modo = A_BASE_DE_DATOS[tema]
  if (!modo) throw new Error('El modo seleccionado no es válido.')

  const { data: sesion } = await supabase.auth.getSession()
  const usuarioId = sesion.session?.user.id
  if (!usuarioId) throw new Error('No hay una sesión activa.')

  const { error } = await supabase
    .from('perfiles')
    .update({ preferencia_modo: modo })
    .eq('id', usuarioId)

  if (error) {
    console.error('Error al guardar el tema:', error)
    throw new Error('No se ha podido guardar la preferencia.')
  }
}