
import { supabase } from '../lib/supabase'

const TAMANO_PAGINA = 1000

const MESES_CORTOS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
]

// Convertir importes a céntimos.
function aCentimos(importe) {
  return Math.round(Number(importe || 0) * 100)
}

// Gestionar errores de Supabase.
function gestionarError(error) {
  console.error('Error en resumen:', error)

  throw new Error(
    'No se ha podido obtener la información del resumen.'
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

// Obtener los periodos con actividad financiera.
export async function listarPeriodosResumen() {
  const consulta = supabase
    .from('movimientos_bancos')
    .select('id, fecha')
    .order('id', { ascending: true })

  const movimientos = await consultarTodasLasFilas(consulta)

  const meses = [
    ...new Set(
      movimientos.map(movimiento => movimiento.fecha.slice(0, 7))
    )
  ].sort((a, b) => b.localeCompare(a))

  const anios = [
    ...new Set(meses.map(mes => mes.slice(0, 4))
    )
  ].sort((a, b) => b.localeCompare(a))

  const ahora = new Date()
  const mesActual = [
    ahora.getFullYear(),
    String(ahora.getMonth() + 1).padStart(2, '0')
  ].join('-')

  const anioActual = String(ahora.getFullYear())

  return {
    meses: meses.length > 0 ? meses : [mesActual],
    anios: anios.length > 0 ? anios : [anioActual]
  }
}

// Validar y obtener las fechas del periodo.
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

  return {
    inicio: inicio.toISOString().slice(0, 10),
    fin: fin.toISOString().slice(0, 10)
  }
}

// Validar el periodo seleccionado.
function validarPeriodo(rango, periodo) {
  if (!['mensual', 'anual'].includes(rango)) {
    throw new Error('El rango seleccionado no es válido.')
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
}

// Generar los intervalos que aparecerán en los gráficos.
function generarPeriodos(rango, periodo) {
  const periodos = []

  if (rango === 'mensual') {
    const [anio, mes] = periodo.split('-').map(Number)
    const diasMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate()

    for (let dia = 1; dia <= diasMes; dia += 1) {
      const fecha = [
        anio,
        String(mes).padStart(2, '0'),
        String(dia).padStart(2, '0')
      ].join('-')

      periodos.push({
        clave: fecha,
        etiqueta: String(dia),
        ingresos: 0,
        gastos: 0,
        balance: 0,
        ahorro: 0,
        inversion: 0
      })
    }
  } else {
    const anio = Number(periodo)

    for (let mes = 1; mes <= 12; mes += 1) {
      const clave = [
        anio,
        String(mes).padStart(2, '0')
      ].join('-')

      periodos.push({
        clave,
        etiqueta: MESES_CORTOS[mes - 1],
        ingresos: 0,
        gastos: 0,
        balance: 0,
        ahorro: 0,
        inversion: 0
      })
    }
  }

  return periodos
}

// Obtener la clave temporal de un registro.
function obtenerClaveTemporal(fecha, rango) {
  return rango === 'mensual'
    ? fecha
    : fecha.slice(0, 7)
}

// Consultar registros de ingresos y gastos.
async function consultarRegistros(inicio, fin) {
  const consulta = supabase
    .from('registros')
    .select('id, fecha, tipo, importe, categoria_id')
    .in('tipo', ['ingreso', 'gasto'])
    .gte('fecha', inicio)
    .lt('fecha', fin)
    .order('id', { ascending: true })

  return consultarTodasLasFilas(consulta)
}
// Consultar los nombres de las categorías.
async function consultarCategorias() {
  const consulta = supabase
    .from('categorias')
    .select('id, nombre')
    .order('id', { ascending: true })

  return consultarTodasLasFilas(consulta)
}
// Consultar aportaciones a objetivos.
async function consultarAportaciones(inicio, fin) {
  const consulta = supabase
    .from('aportaciones_objetivos')
    .select('id, fecha, importe')
    .gte('fecha', inicio)
    .lt('fecha', fin)
    .order('id', { ascending: true })

  return consultarTodasLasFilas(consulta)
}

// Consultar inversiones.
async function consultarInversiones(inicio, fin) {
  const consulta = supabase
    .from('inversiones')
    .select('id, fecha, importe')
    .gte('fecha', inicio)
    .lt('fecha', fin)
    .order('id', { ascending: true })

  return consultarTodasLasFilas(consulta)
}

// Calcular los indicadores del patrimonio actual.
async function calcularPatrimonio() {
  const [
    bancos,
    movimientos,
    objetivos,
    inversiones
  ] = await Promise.all([
    consultarTodasLasFilas(
      supabase
        .from('bancos')
        .select('id, saldo_inicial')
        .eq('eliminado', false)
        .order('id', { ascending: true })
    ),

    consultarTodasLasFilas(
      supabase
        .from('movimientos_bancos')
        .select('id, banco_id, importe')
        .order('id', { ascending: true })
    ),

    consultarTodasLasFilas(
      supabase
        .from('objetivos')
        .select('id, saldo_actual')
        .order('id', { ascending: true })
    ),

    consultarTodasLasFilas(
      supabase
        .from('inversiones')
        .select('id, importe')
        .order('id', { ascending: true })
    )
  ])

  // Calcular los movimientos acumulados por banco.
  const movimientosPorBanco = new Map()

  movimientos.forEach(movimiento => {
    const bancoId = String(movimiento.banco_id)
    const acumulado = movimientosPorBanco.get(bancoId) || 0

    movimientosPorBanco.set(
      bancoId,
      acumulado + aCentimos(movimiento.importe)
    )
  })

  // Solo se contabilizan los bancos activos.
  const saldoBancosCentimos = bancos.reduce((total, banco) => {
    const saldoInicial = aCentimos(banco.saldo_inicial)
    const movimientosBanco =
      movimientosPorBanco.get(String(banco.id)) || 0

    return total + saldoInicial + movimientosBanco
  }, 0)

  const ahorroCentimos = objetivos.reduce(
    (total, objetivo) => total + aCentimos(objetivo.saldo_actual),
    0
  )

  const inversionCentimos = inversiones.reduce(
    (total, inversion) => total + aCentimos(inversion.importe),
    0
  )

  const patrimonioCentimos =
    saldoBancosCentimos +
    ahorroCentimos +
    inversionCentimos

  return {
    bancos: saldoBancosCentimos / 100,
    ahorro: ahorroCentimos / 100,
    inversiones: inversionCentimos / 100,
    total: patrimonioCentimos / 100
  }
}

// Calcular ingresos, gastos y evolución temporal.
function calcularOperaciones(registros, periodos) {
  let ingresosCentimos = 0
  let gastosCentimos = 0

  const periodosPorClave = new Map(
    periodos.map(periodo => [periodo.clave, periodo])
  )

  registros.forEach(registro => {
    const importe = aCentimos(registro.importe)

    const periodo = periodosPorClave.get(
      registro.fecha
    ) || periodosPorClave.get(
      registro.fecha.slice(0, 7)
    )

    if (registro.tipo === 'ingreso') {
      ingresosCentimos += importe

      if (periodo) {
        periodo.ingresos += importe
      }
    }

    if (registro.tipo === 'gasto') {
      gastosCentimos += importe

      if (periodo) {
        periodo.gastos += importe
      }
    }
  })

  periodos.forEach(periodo => {
    periodo.balance = periodo.ingresos - periodo.gastos

    periodo.ingresos /= 100
    periodo.gastos /= 100
    periodo.balance /= 100
  })

  return {
    ingresos: ingresosCentimos / 100,
    gastos: gastosCentimos / 100,
    balance: (ingresosCentimos - gastosCentimos) / 100
  }
}
// Sumar los importes del periodo por categoría, de mayor a menor.
function calcularCategorias(registros, categorias) {
  const nombres = new Map(
    categorias.map(categoria => [categoria.id, categoria.nombre])
  )

  const acumulados = { ingreso: new Map(), gasto: new Map() }

  registros.forEach(registro => {
    const acumulado = acumulados[registro.tipo]
    if (!acumulado) return

    const actual = acumulado.get(registro.categoria_id) || 0

    acumulado.set(
      registro.categoria_id,
      actual + aCentimos(registro.importe)
    )
  })

  function ordenar(acumulado) {
    return [...acumulado]
      .map(([id, centimos]) => ({
        nombre: nombres.get(id) || 'Sin categoría',
        importe: centimos / 100
      }))
      .sort(
        (a, b) =>
          b.importe - a.importe || a.nombre.localeCompare(b.nombre)
      )
  }

  return {
    ingresos: ordenar(acumulados.ingreso),
    gastos: ordenar(acumulados.gasto)
  }
}
// Incorporar ahorro e inversiones a la evolución temporal.
function calcularEvolucionPatrimonial(
  aportaciones,
  inversiones,
  periodos,
  rango
) {
  const periodosPorClave = new Map(
    periodos.map(periodo => [periodo.clave, periodo])
  )

  aportaciones.forEach(aportacion => {
    const clave = obtenerClaveTemporal(aportacion.fecha, rango)
    const periodo = periodosPorClave.get(clave)

    if (periodo) {
      periodo.ahorro += aCentimos(aportacion.importe)
    }
  })

  inversiones.forEach(inversion => {
    const clave = obtenerClaveTemporal(inversion.fecha, rango)
    const periodo = periodosPorClave.get(clave)

    if (periodo) {
      periodo.inversion += aCentimos(inversion.importe)
    }
  })

  periodos.forEach(periodo => {
    periodo.ahorro /= 100
    periodo.inversion /= 100
  })
}

// Obtener el resumen completo.
export async function obtenerResumen({ rango, periodo }) {
  validarPeriodo(rango, periodo)

  const fechas = obtenerFechasPeriodo(rango, periodo)

  const [
    registros,
    aportaciones,
    inversiones,
    patrimonio,
    nombresCategorias
  ] = await Promise.all([
    consultarRegistros(fechas.inicio, fechas.fin),
    consultarAportaciones(fechas.inicio, fechas.fin),
    consultarInversiones(fechas.inicio, fechas.fin),
    calcularPatrimonio(),
    consultarCategorias()
  ])

  const periodos = generarPeriodos(rango, periodo)

  const operaciones = calcularOperaciones(
    registros,
    periodos
  )

  calcularEvolucionPatrimonial(
    aportaciones,
    inversiones,
    periodos,
    rango
  )

  return {
    periodo,
    rango,
    operaciones,
    patrimonio,
    categorias: calcularCategorias(registros, nombresCategorias),
    evolucion: periodos
  }
}
