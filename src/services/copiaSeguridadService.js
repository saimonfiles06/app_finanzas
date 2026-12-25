import { supabase } from '../lib/supabase'
import { obtenerFechaActual } from '../utils/fechas'

// Columnas del CSV. Cada fila usa solo las que le corresponden.
export const COLUMNAS = [
  'seccion',
  'id',
  'fecha',
  'nombre',
  'tipo',
  'importe',
  'banco',
  'banco_destino',
  'categoria',
  'objetivo',
  'descripcion',
  'periodo',
  'fecha_objetivo',
  'permite_ingresos',
  'permite_gastos',
  'archivado',
  'fondo_emergencia',
  'configurado',
  // Referencias por id: permiten restaurar aunque haya nombres repetidos.
  'banco_id',
  'banco_destino_id',
  'categoria_id',
  'objetivo_id',
]

// Leer todas las filas de una tabla, evitando el límite de 1000 filas.
// La seguridad por filas (RLS) devuelve solo las del usuario.
async function leerTabla(tabla, campos, filtro) {
  const TAMANO_PAGINA = 1000
  const filas = []

  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    let consulta = supabase.from(tabla).select(campos)
    if (filtro) consulta = consulta.eq(...filtro)

    const { data, error } = await consulta
      .order('id', { ascending: true })
      .range(desde, desde + TAMANO_PAGINA - 1)

    if (error) {
      console.error(`Error al copiar ${tabla}:`, error)
      throw new Error('No se ha podido generar la copia de seguridad.')
    }

    filas.push(...data)
    if (data.length < TAMANO_PAGINA) return filas
  }
}

function formatearCelda(valor) {
  if (valor === null || valor === undefined) return ''
  if (typeof valor === 'boolean') return valor ? 'si' : 'no'
  // Coma decimal, para que Excel en español lo lea como número.
  if (typeof valor === 'number') return String(valor).replace('.', ',')

  let texto = String(valor)
  // Evita que Excel ejecute como fórmula un texto escrito por el usuario.
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`

  return /[;"\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

export function generarCsv(filas) {
  const lineas = filas.map((fila) =>
    COLUMNAS.map((columna) => formatearCelda(fila[columna])).join(';')
  )

  return [COLUMNAS.join(';'), ...lineas].join('\r\n')
}

// Reunir todos los datos del usuario como filas del CSV.
export async function obtenerFilasCopia() {
  const [
    bancos,
    categorias,
    objetivos,
    presupuestos,
    registros,
    aportaciones,
    inversiones,
    traspasos,
    ajustes,
  ] = await Promise.all([
    leerTabla(
      'bancos',
      'id, nombre, saldo_inicial, fecha_inicial, permite_ingresos, permite_gastos, eliminado'
    ),
    leerTabla('categorias', 'id, nombre, tipo'),
    leerTabla(
      'objetivos',
      'id, nombre, cantidad_objetivo, fecha_objetivo, es_fondo_emergencia, configurado'
    ),
    leerTabla('presupuestos', 'id, categoria_id, tipo, limite, periodo'),
    leerTabla(
      'registros',
      'id, banco_id, categoria_id, tipo, importe, fecha, descripcion'
    ),
    leerTabla(
      'aportaciones_objetivos',
      'id, objetivo_id, banco_id, importe, fecha, descripcion'
    ),
    leerTabla('inversiones', 'id, banco_id, importe, fecha, descripcion'),
    leerTabla(
      'traspasos',
      'id, banco_origen_id, banco_destino_id, importe, fecha, descripcion'
    ),
    leerTabla(
      'movimientos_bancos',
      'id, banco_id, importe, fecha, descripcion',
      ['tipo', 'ajuste']
    ),
  ])

  const nombres = (lista) => new Map(lista.map((x) => [x.id, x.nombre]))
  const banco = nombres(bancos)
  const categoria = nombres(categorias)
  const objetivo = nombres(objetivos)

  // Los movimientos se ordenan por fecha.
  const porFecha = (lista) =>
    [...lista].sort((a, b) => a.fecha.localeCompare(b.fecha))

  // Datos comunes a todos los movimientos.
  const movimiento = (seccion, x) => ({
    seccion,
    id: x.id,
    fecha: x.fecha,
    importe: Number(x.importe),
    banco: banco.get(x.banco_id),
    banco_id: x.banco_id,
    descripcion: x.descripcion,
  })

  return [
    ...bancos.map((x) => ({
      seccion: 'banco',
      id: x.id,
      fecha: x.fecha_inicial,
      nombre: x.nombre,
      importe: Number(x.saldo_inicial),
      permite_ingresos: x.permite_ingresos,
      permite_gastos: x.permite_gastos,
      archivado: x.eliminado,
    })),
    ...categorias.map((x) => ({
      seccion: 'categoria',
      id: x.id,
      nombre: x.nombre,
      tipo: x.tipo,
    })),
    ...objetivos.map((x) => ({
      seccion: 'objetivo',
      id: x.id,
      nombre: x.nombre,
      importe: Number(x.cantidad_objetivo),
      fecha_objetivo: x.fecha_objetivo,
      fondo_emergencia: x.es_fondo_emergencia,
      configurado: x.configurado,
    })),
    ...presupuestos.map((x) => ({
      seccion: 'presupuesto',
      id: x.id,
      tipo: x.tipo,
      importe: Number(x.limite),
      categoria: categoria.get(x.categoria_id),
      categoria_id: x.categoria_id,
      periodo: x.periodo,
    })),
    ...porFecha(registros).map((x) => ({
      ...movimiento('registro', x),
      tipo: x.tipo,
      categoria: categoria.get(x.categoria_id),
      categoria_id: x.categoria_id,
    })),
    ...porFecha(aportaciones).map((x) => ({
      ...movimiento('aportacion', x),
      objetivo: objetivo.get(x.objetivo_id),
      objetivo_id: x.objetivo_id,
    })),
    ...porFecha(inversiones).map((x) => movimiento('inversion', x)),
    ...porFecha(traspasos).map((x) => ({
      ...movimiento('traspaso', x),
      banco: banco.get(x.banco_origen_id),
      banco_id: x.banco_origen_id,
      banco_destino: banco.get(x.banco_destino_id),
      banco_destino_id: x.banco_destino_id,
    })),
    ...porFecha(ajustes).map((x) => movimiento('ajuste', x)),
  ]
}

// Generar el fichero y descargarlo en el navegador.
export async function descargarCopiaSeguridad() {
  const csv = generarCsv(await obtenerFilasCopia())

  // El BOM inicial hace que Excel respete las tildes.
  const fichero = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(fichero)
  const enlace = document.createElement('a')

  enlace.href = url
  enlace.download = `copia-seguridad-finanzas-${obtenerFechaActual()}.csv`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()

  // Se libera más tarde para no cortar la descarga en algunos navegadores.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}