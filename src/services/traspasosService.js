
import { supabase } from '../lib/supabase'

// Campos de un traspaso.
const CAMPOS_TRASPASO = `
  id,
  banco_origen_id,
  banco_destino_id,
  importe,
  fecha,
  descripcion,
  fecha_creacion
`

// Validar los datos del traspaso.
function validarTraspaso(datos) {
  if (
    !datos.banco_origen_id ||
    !Number.isFinite(Number(datos.banco_origen_id))
  ) {
    throw new Error('Selecciona un banco de origen válido.')
  }

  if (
    !datos.banco_destino_id ||
    !Number.isFinite(Number(datos.banco_destino_id))
  ) {
    throw new Error('Selecciona un banco de destino válido.')
  }

  if (
    Number(datos.banco_origen_id) ===
    Number(datos.banco_destino_id)
  ) {
    throw new Error('Los bancos de origen y destino deben ser diferentes.')
  }

  const importe = Number(datos.importe)

  if (
    datos.importe === '' ||
    datos.importe === null ||
    datos.importe === undefined ||
    !Number.isFinite(importe) ||
    importe <= 0 ||
    Math.abs(importe * 100 - Math.round(importe * 100)) > 0.0000001
  ) {
    throw new Error(
      'Introduce un importe válido mayor que cero y con un máximo de dos decimales.'
    )
  }

  if (!datos.fecha) {
    throw new Error('La fecha del traspaso es obligatoria.')
  }

  if (
    datos.descripcion &&
    datos.descripcion.trim().length > 250
  ) {
    throw new Error('La descripción no puede superar los 250 caracteres.')
  }
}

// Validar el identificador de un traspaso.
function validarIdTraspaso(id) {
  if (!id || typeof id !== 'string') {
    throw new Error('El traspaso seleccionado no es válido.')
  }
}

// Gestionar errores de Supabase.
function gestionarError(error) {
  switch (error.code) {
    case '23503':
      throw new Error('Uno de los bancos seleccionados no es válido.')

    case '23514':
      throw new Error(
        'Los datos del traspaso no cumplen las condiciones permitidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    case 'P0001':
      throw new Error(error.message)

    default:
      console.error('Error en traspasos:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar el traspaso.'
      )
  }
}

// Listar los traspasos del usuario.
export async function listarTraspasos() {
  const { data, error } = await supabase
    .from('traspasos')
    .select(CAMPOS_TRASPASO)
    .order('fecha', { ascending: false })
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data || []
}

// Crear un traspaso mediante la función RPC de Supabase.
export async function crearTraspaso(datos) {
  validarTraspaso(datos)

  const { data, error } = await supabase.rpc(
    'ejecutar_traspaso',
    {
      p_banco_origen_id: Number(datos.banco_origen_id),
      p_banco_destino_id: Number(datos.banco_destino_id),
      p_importe: Number(datos.importe),
      p_fecha: datos.fecha,
      p_descripcion: datos.descripcion?.trim() || null
    }
  )

  if (error) gestionarError(error)

  return data
}

// Actualizar un traspaso mediante la función RPC de Supabase.
export async function actualizarTraspaso(id, datos) {
  validarIdTraspaso(id)
  validarTraspaso(datos)

  const { data, error } = await supabase.rpc(
    'actualizar_traspaso',
    {
      p_traspaso_id: id,
      p_banco_origen_id: Number(datos.banco_origen_id),
      p_banco_destino_id: Number(datos.banco_destino_id),
      p_importe: Number(datos.importe),
      p_fecha: datos.fecha,
      p_descripcion: datos.descripcion?.trim() || null
    }
  )

  if (error) gestionarError(error)

  return data
}

// Eliminar un traspaso mediante la función RPC de Supabase.
export async function eliminarTraspaso(id) {
  validarIdTraspaso(id)

  const { data, error } = await supabase.rpc(
    'eliminar_traspaso',
    {
      p_traspaso_id: id
    }
  )

  if (error) gestionarError(error)

  return data
}
