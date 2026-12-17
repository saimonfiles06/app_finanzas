
import { supabase } from '../lib/supabase'

// Campos de una aportación.
const CAMPOS_APORTACION = `
  id,
  objetivo_id,
  banco_id,
  importe,
  fecha,
  descripcion,
  fecha_creacion
`

// Validar los datos de una aportación.
function validarAportacion(datos) {
  if (
    !datos.objetivo_id ||
    !Number.isFinite(Number(datos.objetivo_id))
  ) {
    throw new Error('Selecciona un objetivo válido.')
  }

  if (
    !datos.banco_id ||
    !Number.isFinite(Number(datos.banco_id))
  ) {
    throw new Error('Selecciona un banco válido.')
  }

  if (
    datos.importe === '' ||
    datos.importe === null ||
    datos.importe === undefined ||
    !Number.isFinite(Number(datos.importe)) ||
    Number(datos.importe) <= 0
  ) {
    throw new Error('Introduce un importe válido mayor que cero.')
  }

  if (!datos.fecha) {
    throw new Error('La fecha de la aportación es obligatoria.')
  }
}

// Comprobar que el banco puede recibir una operación de gasto.
async function validarBancoAportacion(bancoId) {
  const { data: banco, error } = await supabase
    .from('bancos')
    .select('id, nombre, permite_gastos, eliminado')
    .eq('id', bancoId)
    .maybeSingle()

  if (error) gestionarError(error)

  if (!banco || banco.eliminado) {
    throw new Error('El banco seleccionado no existe o está eliminado.')
  }

  if (!banco.permite_gastos) {
    throw new Error('El banco seleccionado no permite realizar gastos.')
  }

  return banco
}

// Gestionar errores de Supabase.
function gestionarError(error) {
  switch (error.code) {
    case '23503':
      throw new Error(
        'El banco o el objetivo seleccionado no son válidos.'
      )

    case '23514':
      throw new Error(
        'Los datos de la aportación no cumplen las condiciones permitidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    case 'P0001':
      throw new Error(error.message)

    default:
      console.error('Error en aportaciones:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar las aportaciones.'
      )
  }
}

// Listar las aportaciones del usuario.
export async function listarAportaciones() {
  const { data, error } = await supabase
    .from('aportaciones_objetivos')
    .select(CAMPOS_APORTACION)
    .order('fecha', { ascending: false })
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data || []
}

// Crear una aportación.
export async function crearAportacion(datos) {
  validarAportacion(datos)

  await validarBancoAportacion(datos.banco_id)

  const { data, error } = await supabase
    .from('aportaciones_objetivos')
    .insert({
      objetivo_id: Number(datos.objetivo_id),
      banco_id: Number(datos.banco_id),
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .select(CAMPOS_APORTACION)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar una aportación.
export async function actualizarAportacion(id, datos) {
  validarAportacion(datos)

  await validarBancoAportacion(datos.banco_id)

  const { data, error } = await supabase
    .from('aportaciones_objetivos')
    .update({
      objetivo_id: Number(datos.objetivo_id),
      banco_id: Number(datos.banco_id),
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .eq('id', id)
    .select(CAMPOS_APORTACION)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar una aportación.
export async function eliminarAportacion(id) {
  const { data, error } = await supabase
    .from('aportaciones_objetivos')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error(
      'No se ha encontrado la aportación que quieres eliminar.'
    )
  }

  return data
}
