
import { supabase } from '../lib/supabase'

// Campos de una inversión.
const CAMPOS_INVERSION = `
  id,
  banco_id,
  importe,
  fecha,
  descripcion,
  fecha_creacion
`

// Validar los datos de una inversión.
function validarInversion(datos) {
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
    throw new Error('La fecha de la inversión es obligatoria.')
  }
}

// Comprobar que el banco permite realizar gastos.
async function validarBancoInversion(bancoId) {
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
      throw new Error('El banco seleccionado no es válido.')

    case '23514':
      throw new Error(
        'Los datos de la inversión no cumplen las condiciones permitidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    case 'P0001':
      throw new Error(error.message)

    default:
      console.error('Error en inversiones:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar las inversiones.'
      )
  }
}

// Listar las inversiones del usuario.
export async function listarInversiones() {
  const { data, error } = await supabase
    .from('inversiones')
    .select(CAMPOS_INVERSION)
    .order('fecha', { ascending: false })
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data || []
}

// Crear una inversión.
export async function crearInversion(datos) {
  validarInversion(datos)

  await validarBancoInversion(Number(datos.banco_id))

  const { data, error } = await supabase
    .from('inversiones')
    .insert({
      banco_id: Number(datos.banco_id),
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .select(CAMPOS_INVERSION)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar una inversión.
export async function actualizarInversion(id, datos) {
  validarInversion(datos)

  await validarBancoInversion(Number(datos.banco_id))

  const { data, error } = await supabase
    .from('inversiones')
    .update({
      banco_id: Number(datos.banco_id),
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .eq('id', id)
    .select(CAMPOS_INVERSION)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar una inversión.
export async function eliminarInversion(id) {
  const { data, error } = await supabase
    .from('inversiones')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error(
      'No se ha encontrado la inversión que quieres eliminar.'
    )
  }

  return data
}
