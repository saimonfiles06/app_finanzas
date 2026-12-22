
import { supabase } from '../lib/supabase'

const TAMANO_PAGINA = 1000

const CAMPOS_ANALISIS = `
  id,
  importe,
  tipo,
  fecha,
  categoria_id,
  banco_id,
  categoria:categorias!registros_categoria_id_usuario_id_tipo_fkey(nombre)
`

function gestionarError(error) {
  console.error('Error en análisis de ingresos y gastos:', error)

  throw new Error(
    'No se ha podido obtener la información financiera.'
  )
}

// Recuperar todos los resultados, evitando el límite de 1000 filas.
async function consultarTodasLasFilas(consulta) {
  let resultados = []
  let desde = 0

  while (true) {
    const { data, error } = await consulta.range(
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

// Obtener los periodos que tienen ingresos o gastos.
export async function listarPeriodosIngresosGastos() {
  const consulta = supabase
    .from('registros')
    .select('id, fecha')
    .in('tipo', ['ingreso', 'gasto'])
    .order('id', { ascending: true })

  const registros = await consultarTodasLasFilas(consulta)

  const meses = [
    ...new Set(
      registros.map(registro => registro.fecha.slice(0, 7))
    )
  ].sort((a, b) => b.localeCompare(a))

  const anios = [
    ...new Set(meses.map(mes => mes.slice(0, 4)))
  ].sort((a, b) => b.localeCompare(a))

  return { meses, anios }
}

// Obtener los límites de un periodo y su periodo anterior.
function obtenerFechasPeriodo(rango, periodo) {
  let inicio
  let fin

  if (rango === 'mensual') {
    const [anio, mes] = periodo.split('-').map(Number)

    inicio = new Date(Date.UTC(anio, mes - 1, 1))
    fin = new Date(Date.UTC(anio, mes, 1))
  } else {
    const anio = Number(periodo)

    inicio = new Date(Date.UTC(anio, 0, 1))
    fin = new Date(Date.UTC(anio + 1, 0, 1))
  }

  const inicioAnterior = new Date(inicio)

  if (rango === 'mensual') {
    inicioAnterior.setUTCMonth(
      inicioAnterior.getUTCMonth() - 1
    )
  } else {
    inicioAnterior.setUTCFullYear(
      inicioAnterior.getUTCFullYear() - 1
    )
  }

  return {
    inicio: inicio.toISOString().slice(0, 10),
    fin: fin.toISOString().slice(0, 10),
    inicioAnterior: inicioAnterior.toISOString().slice(0, 10),
    finAnterior: inicio.toISOString().slice(0, 10)
  }
}

// Convertir importes a céntimos para evitar errores de precisión.
function aCentimos(importe) {
  return Math.round(Number(importe) * 100)
}

// Obtener el resumen de un conjunto de registros.
function calcularResumen(registros, dias) {
  let ingresosCentimos = 0
  let gastosCentimos = 0

  const categoriasIngresos = new Map()
  const categoriasGastos = new Map()

  registros.forEach(registro => {
    const importe = aCentimos(registro.importe)

    if (registro.tipo === 'ingreso') {
      ingresosCentimos += importe

      const id = registro.categoria_id ?? 'sin-categoria'
      const nombre = registro.categoria?.nombre || 'Sin categoría'
      const categoria = categoriasIngresos.get(id) || {
        id,
        nombre,
        importeCentimos: 0
      }

      categoria.importeCentimos += importe
      categoriasIngresos.set(id, categoria)
    }

    if (registro.tipo === 'gasto') {
      gastosCentimos += importe

      const id = registro.categoria_id ?? 'sin-categoria'
      const nombre = registro.categoria?.nombre || 'Sin categoría'
      const categoria = categoriasGastos.get(id) || {
        id,
        nombre,
        importeCentimos: 0
      }

      categoria.importeCentimos += importe
      categoriasGastos.set(id, categoria)
    }
  })

  const ingresos = ingresosCentimos / 100
  const gastos = gastosCentimos / 100

  function convertirCategorias(categorias, totalCentimos) {
    return [...categorias.values()]
      .map(categoria => ({
        id: categoria.id,
        nombre: categoria.nombre,
        importe: categoria.importeCentimos / 100,
        porcentaje: totalCentimos > 0
          ? categoria.importeCentimos / totalCentimos * 100
          : 0
      }))
      .sort((a, b) => b.importe - a.importe)
  }

  return {
    ingresos,
    gastos,
    balance: (ingresosCentimos - gastosCentimos) / 100,
    tasaAhorro: ingresosCentimos > 0
      ? (ingresosCentimos - gastosCentimos) /
        ingresosCentimos * 100
      : null,
    mediaDiariaIngresos: dias > 0 ? ingresos / dias : 0,
    mediaDiariaGastos: dias > 0 ? gastos / dias : 0,
    categoriasIngresos: convertirCategorias(
      categoriasIngresos,
      ingresosCentimos
    ),
    categoriasGastos: convertirCategorias(
      categoriasGastos,
      gastosCentimos
    )
  }
}

// Calcular la variación respecto al periodo anterior.
function calcularVariacion(actual, anterior) {
  const diferencia = Math.round((actual - anterior) * 100) / 100

  return {
    diferencia,
    porcentaje: anterior === 0
      ? (actual === 0 ? 0 : null)
      : diferencia / anterior * 100
  }
}

// Obtener los registros de un periodo concreto.
async function consultarRegistros(inicio, fin, bancoId, categoriaId) {
  let consulta = supabase
    .from('registros')
    .select(CAMPOS_ANALISIS)
    .in('tipo', ['ingreso', 'gasto'])
    .gte('fecha', inicio)
    .lt('fecha', fin)
    .order('id', { ascending: true })

  if (bancoId !== null && bancoId !== undefined && bancoId !== '') {
    consulta = consulta.eq('banco_id', bancoId)
  }
  if (categoriaId !== null && categoriaId !== undefined && categoriaId !== '') {
    consulta = consulta.eq('categoria_id', categoriaId)
  }
  return consultarTodasLasFilas(consulta)
}

// Obtener todo el análisis de ingresos y gastos.
export async function obtenerAnalisisIngresosGastos({
  rango,
  periodo,
  bancoId = '',
  categoriaId = ''
}) {
  if (!['mensual', 'anual'].includes(rango)) {
    throw new Error('El rango seleccionado no es válido.')
  }

  if (!periodo) {
    throw new Error('Selecciona un periodo válido.')
  }

  if (
    rango === 'mensual' &&
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)
  ) {
    throw new Error('El mes seleccionado no es válido.')
  }

  if (
    rango === 'anual' &&
    !/^\d{4}$/.test(periodo)
  ) {
    throw new Error('El año seleccionado no es válido.')
  }

  const fechas = obtenerFechasPeriodo(rango, periodo)

  const dias = (
    new Date(`${fechas.fin}T00:00:00Z`) -
    new Date(`${fechas.inicio}T00:00:00Z`)
  ) / 86400000

  const [
    registrosActuales,
    registrosAnteriores
  ] = await Promise.all([
    consultarRegistros(fechas.inicio, fechas.fin, bancoId, categoriaId),
    consultarRegistros(
      fechas.inicioAnterior,
      fechas.finAnterior,
      bancoId,
      categoriaId
    )
  ])
  const actual = calcularResumen(registrosActuales, dias)

  const anterior = calcularResumen(
    registrosAnteriores,
    dias
  )

  return {
    ...actual,
    variaciones: {
      ingresos: calcularVariacion(
        actual.ingresos,
        anterior.ingresos
      ),
      gastos: calcularVariacion(
        actual.gastos,
        anterior.gastos
      ),
      balance: calcularVariacion(
        actual.balance,
        anterior.balance
      )
    }
  }
}
