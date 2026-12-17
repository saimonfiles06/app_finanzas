
import { supabase } from '../lib/supabase'

const CAMPOS_OBJETIVO = `
  id,
  nombre,
  cantidad_objetivo,
  fecha_objetivo,
  saldo_actual,
  fecha_saldo,
  es_fondo_emergencia,
  configurado,
  fecha_creacion
`

// Validar los datos del objetivo.
function validarObjetivo(datos) {
  if (!datos.nombre || !datos.nombre.trim()) {
    throw new Error('El nombre del objetivo es obligatorio.')
  }

  if (
    datos.configurado &&
    (
      datos.cantidad_objetivo === '' ||
      datos.cantidad_objetivo === null ||
      datos.cantidad_objetivo === undefined ||
      !Number.isFinite(Number(datos.cantidad_objetivo)) ||
      Number(datos.cantidad_objetivo) <= 0
    )
  ) {
    throw new Error(
      'La cantidad objetivo debe ser superior a cero.'
    )
  }

  if (
    datos.es_fondo_emergencia &&
    datos.nombre.trim() !== 'Fondo de emergencia'
  ) {
    throw new Error(
      'El fondo de emergencia debe tener ese nombre exacto.'
    )
  }
}

// Gestionar errores de Supabase.
function gestionarError(error) {
  switch (error.code) {
    case '23503':
      throw new Error(
        'No se puede eliminar este objetivo porque tiene aportaciones relacionadas.'
      )

    case '23505':
      throw new Error(
        'Ya existe un objetivo con esos datos.'
      )

    case '23514':
      throw new Error(
        'Los datos del objetivo no cumplen las restricciones establecidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    default:
      console.error('Error en objetivos:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar los objetivos.'
      )
  }
}

// Listar los objetivos del usuario.
export async function listarObjetivos() {
  const { data, error } = await supabase
    .from('objetivos')
    .select(CAMPOS_OBJETIVO)
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data || []
}

// Crear un objetivo.
export async function crearObjetivo(datos) {
  validarObjetivo(datos)

  const { data, error } = await supabase
    .from('objetivos')
    .insert({
      nombre: datos.nombre.trim(),
      cantidad_objetivo: datos.configurado
        ? Number(datos.cantidad_objetivo)
        : 0,
      fecha_objetivo: datos.fecha_objetivo || null,
      es_fondo_emergencia: Boolean(datos.es_fondo_emergencia),
      configurado: Boolean(datos.configurado)
    })
    .select(CAMPOS_OBJETIVO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar un objetivo.
export async function actualizarObjetivo(id, datos) {
  validarObjetivo(datos)

  const { data, error } = await supabase
    .from('objetivos')
    .update({
      nombre: datos.nombre.trim(),
      cantidad_objetivo: datos.configurado
        ? Number(datos.cantidad_objetivo)
        : 0,
      fecha_objetivo: datos.fecha_objetivo || null,
      es_fondo_emergencia: Boolean(datos.es_fondo_emergencia),
      configurado: Boolean(datos.configurado)
    })
    .eq('id', id)
    .select(CAMPOS_OBJETIVO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar un objetivo.
export async function eliminarObjetivo(id) {
  // Comprobar si es el fondo de emergencia.
  const { data: objetivo, error: errorConsulta } = await supabase
    .from('objetivos')
    .select('id, es_fondo_emergencia')
    .eq('id', id)
    .maybeSingle()

  if (errorConsulta) gestionarError(errorConsulta)

  if (!objetivo) {
    throw new Error(
      'No se ha encontrado el objetivo que quieres eliminar.'
    )
  }

  if (objetivo.es_fondo_emergencia) {
    throw new Error(
      'El fondo de emergencia no se puede eliminar.'
    )
  }

  const { data, error } = await supabase
    .from('objetivos')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error(
      'No se ha podido eliminar el objetivo.'
    )
  }

  return data
}
