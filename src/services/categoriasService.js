
import { supabase } from '../lib/supabase'

const CAMPOS_CATEGORIA = 'id, nombre, tipo, fecha_creacion'

// Comprueba los datos antes de enviarlos a Supabase.
function validarCategoria(nombre, tipo) {
  if (!nombre || !nombre.trim()) {
    throw new Error('El nombre de la categoría es obligatorio.')
  }

  if (!['ingreso', 'gasto'].includes(tipo)) {
    throw new Error('El tipo de categoría no es válido.')
  }
}

// Traduce los errores de PostgreSQL a mensajes comprensibles.
function gestionarError(error) {
  switch (error.code) {
    case '23505':
      throw new Error('Ya existe una categoría con ese nombre y tipo.')

    case '23503':
      throw new Error(
        'No se puede eliminar esta categoría porque está relacionada con otros registros.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    default:
      console.error('Error en categorías:', error)
      throw new Error('Ha ocurrido un error al gestionar las categorías.')
  }
}

// Obtener todas las categorías del usuario autenticado.
export async function listarCategorias() {
  const { data, error } = await supabase
    .from('categorias')
    .select(CAMPOS_CATEGORIA)
    .order('nombre', { ascending: true })

  if (error) gestionarError(error)

  return data
}

// Crear una categoría.
export async function crearCategoria(nombre, tipo) {
  validarCategoria(nombre, tipo)

  const { data, error } = await supabase
    .from('categorias')
    .insert({
      nombre: nombre.trim(),
      tipo
    })
    .select(CAMPOS_CATEGORIA)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar el nombre de una categoría.
export async function actualizarCategoria(id, nombre) {
  if (!nombre || !nombre.trim()) {
    throw new Error('El nombre de la categoría es obligatorio.')
  }

  const { data, error } = await supabase
    .from('categorias')
    .update({
      nombre: nombre.trim()
    })
    .eq('id', id)
    .select(CAMPOS_CATEGORIA)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar una categoría.
export async function eliminarCategoria(id) {
  const { data, error } = await supabase
    .from('categorias')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error('No se ha encontrado la categoría que quieres eliminar.')
  }

  return data
}
