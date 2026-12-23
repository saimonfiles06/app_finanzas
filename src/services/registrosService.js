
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

// Leer todas las filas de una consulta, evitando el límite de 1000 filas.
async function leerTodo(construirConsulta) {
  const TAMANO_PAGINA = 1000
  let resultados = []
  let desde = 0

  while (true) {
    const { data, error } = await construirConsulta().range(
      desde,
      desde + TAMANO_PAGINA - 1
    )

    if (error) gestionarError(error)

    resultados = resultados.concat(data || [])

    if (!data || data.length < TAMANO_PAGINA) {
      break
    }

    desde += TAMANO_PAGINA
  }

  return resultados
}

export async function listarRegistros() {
  return leerTodo(() =>
    supabase
      .from('registros')
      .select(CAMPOS_REGISTRO)
      .order('fecha', { ascending: false })
      .order('fecha_creacion', { ascending: false })
      .order('id', { ascending: false })
  )
}

// Todos los movimientos: registros, ahorro, inversiones, traspasos y ajustes.
// Reutiliza la vista v_operaciones (no incluye los ajustes de saldo, que se
// leen de movimientos_bancos).
export async function listarMovimientos() {
  const [operaciones, ajustes] = await Promise.all([
    leerTodo(() =>
      supabase
        .from('v_operaciones')
        .select('*')
        .order('fecha', { ascending: false })
        .order('origen', { ascending: true })
        .order('id', { ascending: false })
    ),
    leerTodo(() =>
      supabase
        .from('movimientos_bancos')
        .select(
          'id, banco_id, importe, fecha, descripcion, banco:bancos!movimientos_bancos_banco_id_usuario_id_fkey(nombre)'
        )
        .eq('tipo', 'ajuste')
        .order('fecha', { ascending: false })
        .order('id', { ascending: false })
    )
  ])

  const normalizadas = operaciones.map((fila) => {
    const importe = Number(fila.importe)
    const esRegistro = fila.origen === 'registro'

    return {
      clave: `${fila.origen}-${fila.id}`,
      id: esRegistro ? Number(fila.id) : fila.id,
      origen: fila.origen,
      tipo: fila.tipo,
      fecha: fila.fecha,
      concepto: esRegistro
        ? fila.observaciones || 'Sin concepto'
        : fila.concepto,
      categoria_id: fila.categoria_id,
      categoria: esRegistro ? fila.concepto : '',
      banco_id: fila.banco_origen_id,
      banco: fila.banco_destino_id
        ? `${fila.cuenta_origen} → ${fila.cuenta_destino}`
        : fila.cuenta_origen,
      descripcion: fila.observaciones || '',
      importe: Math.abs(importe),
      // Efecto sobre el patrimonio: los traspasos no lo modifican.
      efecto:
        fila.tipo === 'ingreso'
          ? importe
          : fila.tipo === 'traspaso'
            ? 0
            : -importe
    }
  })

  const ajustesNormalizados = ajustes.map((fila) => ({
    clave: `ajuste-${fila.id}`,
    id: fila.id,
    origen: 'ajuste',
    tipo: 'ajuste',
    fecha: fila.fecha,
    concepto: fila.descripcion || 'Ajuste de saldo',
    categoria_id: null,
    categoria: '',
    banco_id: fila.banco_id,
    banco: fila.banco?.nombre || '',
    descripcion: fila.descripcion || '',
    importe: Math.abs(Number(fila.importe)),
    efecto: Number(fila.importe)
  }))

  return [...normalizadas, ...ajustesNormalizados]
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
