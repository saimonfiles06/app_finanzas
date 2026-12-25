import { supabase } from '../lib/supabase'
import { listarBancos } from './bancosService'
import { listarCategorias } from './categoriasService'
import { listarRegistros } from './registrosService'

const MAXIMO_FILAS = 2000
const MAXIMO_BYTES = 2 * 1024 * 1024
const OBLIGATORIAS = ['fecha', 'tipo', 'importe', 'banco', 'categoria']

export const PLANTILLA = [
  'fecha;tipo;importe;banco;categoria;descripcion',
  '01/12/2026;ingreso;1500,00;Mi banco;Nómina;Sueldo',
  '03/12/2026;gasto;42,50;Mi banco;Comida;Supermercado',
].join('\r\n')

// Separar el texto en filas y celdas, respetando las comillas.
function leerCsv(texto) {
  const cabecera = texto.split(/\r?\n/, 1)[0]
  const separador = [';', '\t'].find((s) => cabecera.includes(s)) ?? ','
  const filas = []
  let fila = []
  let celda = ''
  let entreComillas = false

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]

    if (entreComillas) {
      if (c !== '"') celda += c
      else if (texto[i + 1] === '"') celda += texto[++i]
      else entreComillas = false
    } else if (c === '"' && celda === '') {
      entreComillas = true
    } else if (c === separador) {
      fila.push(celda)
      celda = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      filas.push([...fila, celda])
      fila = []
      celda = ''
    } else {
      celda += c
    }
  }

  if (celda !== '' || fila.length) filas.push([...fila, celda])
  if (entreComillas) throw new Error('El fichero tiene unas comillas sin cerrar.')

  return filas
}

const sinTildes = (texto) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '')

const igualar = (texto) => texto.trim().toLowerCase()

// Admite AAAA-MM-DD y día/mes/año.
function leerFecha(valor) {
  const partes = valor.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  const iso = partes
    ? `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}`
    : valor
  const fecha = new Date(`${iso}T00:00:00Z`)
  const valida =
    /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
    !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().startsWith(iso)

  return valida ? iso : null
}

// Admite 1234,5 · 1234.50 · 1.234,56 y el símbolo €.
function leerImporte(valor) {
  const texto = valor.replace(/[€\s]/g, '')
  let numero = null

  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(texto)) {
    numero = Number(texto.replaceAll('.', '').replace(',', '.'))
  } else if (/^\d+([.,]\d{1,2})?$/.test(texto)) {
    numero = Number(texto.replace(',', '.'))
  }

  return numero > 0 && numero < 1e10 ? numero : null
}

// Leer los ingresos y gastos del CSV, indicando las filas con errores.
export function interpretarRegistros(texto) {
  const [cabecera = [], ...lineas] = leerCsv(texto.replace(/^\uFEFF/, ''))
  const columnas = cabecera.map((c) => sinTildes(igualar(c)))
  const faltan = OBLIGATORIAS.filter((c) => !columnas.includes(c))

  if (faltan.length) {
    throw new Error(`Faltan las columnas: ${faltan.join(', ')}.`)
  }

  const filas = []
  const errores = []

  lineas.forEach((celdas, i) => {
    const celda = (columna) =>
      (celdas[columnas.indexOf(columna)] ?? '')
        // Quita el apóstrofo que añade la copia de seguridad.
        .replace(/^'(?=[=+\-@\t\r])/, '')
        .trim()

    if (celdas.every((c) => c.trim() === '')) return
    // De una copia de seguridad solo se importan los ingresos y gastos.
    if (columnas.includes('seccion') && igualar(celda('seccion')) !== 'registro') {
      return
    }

    const fila = {
      linea: i + 2,
      fecha: leerFecha(celda('fecha')),
      tipo: igualar(celda('tipo')),
      importe: leerImporte(celda('importe')),
      banco: celda('banco'),
      categoria: celda('categoria'),
      descripcion: celda('descripcion'),
    }
    const fallos = [
      !fila.fecha && 'la fecha no es válida',
      !['ingreso', 'gasto'].includes(fila.tipo) &&
        'el tipo debe ser "ingreso" o "gasto"',
      !fila.importe && 'el importe debe ser un número positivo',
      !fila.banco && 'falta el banco',
      !fila.categoria && 'falta la categoría',
      fila.categoria.length > 100 && 'la categoría es demasiado larga',
      fila.descripcion.length > 255 && 'la descripción es demasiado larga',
    ].filter(Boolean)

    if (fallos.length) errores.push(`Fila ${fila.linea}: ${fallos.join(', ')}.`)
    else filas.push(fila)
  })

  lanzarErrores(errores)

  if (!filas.length) throw new Error('El fichero no contiene ingresos ni gastos.')
  if (filas.length > MAXIMO_FILAS) {
    throw new Error(
      `Se pueden importar ${MAXIMO_FILAS} registros como máximo. Divide el fichero.`
    )
  }

  return filas
}

function lanzarErrores(errores) {
  if (!errores.length) return

  const resto = errores.length - 8
  throw new Error(
    [...errores.slice(0, 8), ...(resto > 0 ? [`...y ${resto} errores más.`] : [])]
      .join('\n')
  )
}

const clave = (r, categoria) =>
  [
    r.fecha,
    r.tipo,
    Number(r.importe).toFixed(2),
    r.banco_id,
    igualar(categoria),
    igualar(r.descripcion || ''),
  ].join('|')

// Cruzar las filas con los datos de la cuenta: bancos, categorías y repetidos.
export function analizar(filas, bancos, categorias, existentes) {
  const disponibles = new Map()
  for (const r of existentes) {
    const k = clave(r, r.categoria?.nombre || '')
    disponibles.set(k, (disponibles.get(k) || 0) + 1)
  }

  const errores = new Set()

  const registros = filas.map((fila) => {
    const candidatos = bancos.filter(
      (b) => igualar(b.nombre) === igualar(fila.banco)
    )
    const banco = candidatos[0]

    if (!banco) {
      errores.add(`Crea antes el banco "${fila.banco}" en la sección Bancos.`)
    } else if (candidatos.length > 1) {
      errores.add(`Tienes varios bancos llamados "${fila.banco}".`)
    } else if (fila.tipo === 'gasto' && !banco.permite_gastos) {
      errores.add(`El banco "${banco.nombre}" no permite gastos.`)
    } else if (fila.tipo === 'ingreso' && !banco.permite_ingresos) {
      errores.add(`El banco "${banco.nombre}" no permite ingresos.`)
    }

    const registro = { ...fila, banco_id: banco?.id }
    const k = clave(registro, fila.categoria)
    const quedan = disponibles.get(k) || 0
    // Cada registro guardado solo descarta una fila igual del fichero.
    if (quedan) disponibles.set(k, quedan - 1)

    return { ...registro, repetido: quedan > 0 }
  })

  lanzarErrores([...errores])

  return { registros, bancos, categorias }
}

const claveCategoria = (c) => `${c.tipo}|${igualar(c.nombre)}`

// Calcular qué se va a importar y cómo quedarán los saldos.
export function resumir(analisis, incluirRepetidos) {
  const registros = analisis.registros.filter(
    (r) => incluirRepetidos || !r.repetido
  )
  const existentes = new Set(analisis.categorias.map(claveCategoria))
  const nuevas = new Map()

  for (const r of registros) {
    const categoria = { nombre: r.categoria, tipo: r.tipo }
    const k = claveCategoria(categoria)
    if (!existentes.has(k)) nuevas.set(k, categoria)
  }

  // Se suma en céntimos para evitar errores de redondeo.
  const centimos = (n) => Math.round(Number(n) * 100)
  const total = (lista) => lista.reduce((s, r) => s + centimos(r.importe), 0)
  const ingresos = registros.filter((r) => r.tipo === 'ingreso')
  const gastos = registros.filter((r) => r.tipo === 'gasto')

  const saldos = analisis.bancos.flatMap((banco) => {
    const suyos = registros.filter((r) => r.banco_id === banco.id)
    if (!suyos.length) return []

    const despues =
      centimos(banco.saldo_actual) +
      total(suyos.filter((r) => r.tipo === 'ingreso')) -
      total(suyos.filter((r) => r.tipo === 'gasto'))

    return [
      {
        nombre: banco.nombre,
        antes: banco.saldo_actual,
        despues: despues / 100,
        insuficiente: despues < 0 && suyos.some((r) => r.tipo === 'gasto'),
        anteriores: suyos.filter((r) => r.fecha < banco.fecha_inicial).length,
      },
    ]
  })

  return {
    registros,
    nuevasCategorias: [...nuevas.values()],
    ingresos: { cantidad: ingresos.length, total: total(ingresos) / 100 },
    gastos: { cantidad: gastos.length, total: total(gastos) / 100 },
    repetidos: analisis.registros.filter((r) => r.repetido).length,
    saldos,
  }
}

// Leer y revisar el fichero elegido, sin guardar nada todavía.
export async function prepararImportacion(fichero) {
  if (fichero.size > MAXIMO_BYTES) {
    throw new Error('El fichero es demasiado grande (máximo 2 MB).')
  }

  const bytes = await fichero.arrayBuffer()
  let texto
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // Excel en español guarda los CSV en esta codificación.
    texto = new TextDecoder('windows-1252').decode(bytes)
  }

  const filas = interpretarRegistros(texto)
  const [bancos, categorias, existentes] = await Promise.all([
    listarBancos(),
    listarCategorias(),
    listarRegistros(),
  ])

  return analizar(filas, bancos, categorias, existentes)
}

// Guardar los registros: se insertan todos o ninguno.
export async function importarRegistros(analisis, incluirRepetidos) {
  const { registros, nuevasCategorias } = resumir(analisis, incluirRepetidos)
  if (!registros.length) throw new Error('No hay registros nuevos que importar.')

  let creadas = []
  if (nuevasCategorias.length) {
    const { data, error } = await supabase
      .from('categorias')
      .insert(nuevasCategorias)
      .select('id, nombre, tipo')

    if (error) {
      console.error('Error al crear categorías:', error)
      throw new Error('No se han podido crear las categorías. No se ha importado nada.')
    }
    creadas = data
  }

  const ids = new Map(
    [...analisis.categorias, ...creadas].map((c) => [claveCategoria(c), c.id])
  )

  // Primero los ingresos, para que haya saldo al insertar los gastos.
  const ordenados = [...registros].sort(
    (a, b) =>
      (a.tipo === 'gasto') - (b.tipo === 'gasto') ||
      a.fecha.localeCompare(b.fecha)
  )

  const { error } = await supabase.from('registros').insert(
    ordenados.map((r) => ({
      banco_id: r.banco_id,
      categoria_id: ids.get(claveCategoria({ nombre: r.categoria, tipo: r.tipo })),
      tipo: r.tipo,
      importe: r.importe,
      fecha: r.fecha,
      descripcion: r.descripcion || null,
    }))
  )

  if (!error) return registros.length

  // Se deshacen las categorías creadas para no dejar restos.
  if (creadas.length) {
    await supabase
      .from('categorias')
      .delete()
      .in('id', creadas.map((c) => c.id))
  }

  if (error.code === 'P0001') {
    throw new Error(`${error.message} No se ha importado nada.`)
  }

  console.error('Error al importar registros:', error)
  throw new Error('No se han podido importar los registros. No se ha importado nada.')
}