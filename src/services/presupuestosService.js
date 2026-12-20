
import { supabase } from '../lib/supabase'

const CAMPOS_PRESUPUESTO = `
  id,
  categoria_id,
  tipo,
  limite,
  periodo,
  fecha_creacion
`

// Validar los datos antes de enviarlos a Supabase.
function validarPresupuesto(datos) {
  if (
    !datos.categoria_id ||
    !Number.isFinite(Number(datos.categoria_id))
  ) {
    throw new Error('Selecciona una categoría válida.')
  }

  if (
    datos.limite === '' ||
    datos.limite === null ||
    datos.limite === undefined ||
    !Number.isFinite(Number(datos.limite)) ||
    Number(datos.limite) <= 0
  ) {
    throw new Error('Introduce un límite válido mayor que cero.')
  }

  if (!['mensual', 'anual'].includes(datos.periodo)) {
    throw new Error('Selecciona un periodo válido.')
  }
}

// Traducir los errores de PostgreSQL.
function gestionarError(error) {
  switch (error.code) {
    case '23505':
      throw new Error(
        'Ya existe un presupuesto para esa categoría y ese periodo.'
      )

    case '23503':
      throw new Error('La categoría seleccionada no es válida.')

    case '23514':
      throw new Error(
        'Los datos del presupuesto no cumplen las condiciones permitidas.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    default:
      console.error('Error en presupuestos:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar los presupuestos.'
      )
  }
}
// Obtener lo gastado en el periodo actual por cada presupuesto (calculado en la base de datos).
export async function listarGastadoPresupuestos() {
  const { data, error } = await supabase
    .from('v_presupuestos')
    .select('id, gastado')

  if (error) gestionarError(error)

  return new Map(
    (data || []).map((fila) => [String(fila.id), Number(fila.gastado)])
  )
}
// Obtener los presupuestos del usuario autenticado.
export async function listarPresupuestos() {
  const { data, error } = await supabase
    .from('presupuestos')
    .select(CAMPOS_PRESUPUESTO)
    .order('fecha_creacion', { ascending: false })

  if (error) gestionarError(error)

  return data || []
}

// Crear un presupuesto.
export async function crearPresupuesto(datos) {
  validarPresupuesto(datos)

  const { data, error } = await supabase
    .from('presupuestos')
    .insert({
      categoria_id: Number(datos.categoria_id),
      tipo: 'gasto',
      limite: Number(datos.limite),
      periodo: datos.periodo
    })
    .select(CAMPOS_PRESUPUESTO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar un presupuesto.
export async function actualizarPresupuesto(id, datos) {
  validarPresupuesto(datos)

  const { data, error } = await supabase
    .from('presupuestos')
    .update({
      categoria_id: Number(datos.categoria_id),
      limite: Number(datos.limite),
      periodo: datos.periodo
    })
    .eq('id', id)
    .select(CAMPOS_PRESUPUESTO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Eliminar un presupuesto.
export async function eliminarPresupuesto(id) {
  const { data, error } = await supabase
    .from('presupuestos')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle()

  if (error) gestionarError(error)

  if (!data) {
    throw new Error(
      'No se ha encontrado el presupuesto que quieres eliminar.'
    )
  }

  return data
}
