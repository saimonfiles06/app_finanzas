
import { supabase } from '../lib/supabase'

const CAMPOS_REGISTRO = `
  id,
  banco_id,
  categoria_id,
  tipo,
  importe,
  fecha,
  descripcion,
  fecha_creacion,
  banco:bancos!registros_banco_id_usuario_id_fkey(nombre),
  categoria:categorias!registros_categoria_id_usuario_id_tipo_fkey(nombre)
`

// Validar los datos antes de enviarlos a Supabase.
function validarRegistro(datos) {
  if (!datos.banco_id || !Number.isFinite(Number(datos.banco_id))) {
    throw new Error('Selecciona un banco válido.')
  }

  if (!datos.categoria_id || !Number.isFinite(Number(datos.categoria_id))) {
    throw new Error('Selecciona una categoría válida.')
  }

  if (!['ingreso', 'gasto'].includes(datos.tipo)) {
    throw new Error('El tipo de registro no es válido.')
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
    throw new Error('La fecha del registro es obligatoria.')
  }
}

// Traducir los errores de PostgreSQL a mensajes comprensibles.
function gestionarError(error) {
  switch (error.code) {
    case '23505':
      throw new Error('Ya existe un registro con esos datos.')

    case '23503':
      throw new Error(
        'El banco o la categoría seleccionados no son válidos.'
      )

    case '23514':
      throw new Error(
        'Los datos del registro no cumplen las condiciones permitidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    case 'P0001':
      throw new Error(error.message)

    default:
      console.error('Error en registros:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar los registros.'
      )
  }
}

// Obtener todos los registros del usuario autenticado.
export async function listarRegistros() {
  const { data, error } = await supabase
    .from('registros')
    .select(CAMPOS_REGISTRO)
    .order('fecha', { ascending: false })
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data
}

// Crear un registro.
export async function crearRegistro(datos) {
  validarRegistro(datos)

  const { data, error } = await supabase
    .from('registros')
    .insert({
      banco_id: datos.banco_id,
      categoria_id: datos.categoria_id,
      tipo: datos.tipo,
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .select(CAMPOS_REGISTRO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar un registro.
export async function actualizarRegistro(id, datos) {
  validarRegistro(datos)

  const { data, error } = await supabase
    .from('registros')
    .update({
      banco_id: datos.banco_id,
      categoria_id: datos.categoria_id,
      tipo: datos.tipo,
      importe: Number(datos.importe),
      fecha: datos.fecha,
      descripcion: datos.descripcion?.trim() || null
    })
    .eq('id', id)
    .select(CAMPOS_REGISTRO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar un registro.
export async function eliminarRegistro(id) {
  const { data, error } = await supabase
    .from('registros')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error(
      'No se ha encontrado el registro que quieres eliminar.'
    )
  }

  return data
}
