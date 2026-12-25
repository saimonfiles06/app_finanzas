import { supabase } from '../lib/supabase'
import { COLUMNAS } from './copiaSeguridadService'

const MAXIMO_FILAS = 5000
const MAXIMO_BYTES = 2 * 1024 * 1024
// Las copias antiguas no traen las referencias por id: se buscan por nombre.
const OPCIONALES = ['banco_id', 'banco_destino_id', 'categoria_id', 'objetivo_id']

const SECCIONES = {
  banco: 'bancos',
  categoria: 'categorias',
  objetivo: 'objetivos',
  presupuesto: 'presupuestos',
  registro: 'registros',
  aportacion: 'aportaciones',
  inversion: 'inversiones',
  traspaso: 'traspasos',
  ajuste: 'ajustes',
}

// Separar el texto en filas y celdas, respetando las comillas.
function leerCsv(texto) {
  const cabecera = texto.split(/\r?\n/, 1)[0]
  const separador = cabecera.includes(';') ? ';' : ','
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

// Convertir el CSV en los datos que espera la función restaurar_copia.
export function interpretarCopia(texto) {
  const [cabecera = [], ...lineas] = leerCsv(texto.replace(/^\uFEFF/, ''))
  const columnas = cabecera.map((c) => c.trim().toLowerCase())
  const faltan = COLUMNAS.filter(
    (c) => !OPCIONALES.includes(c) && !columnas.includes(c)
  )

  if (faltan.length) {
    throw new Error(
      `No parece una copia de seguridad. Faltan las columnas: ${faltan.join(', ')}.`
    )
  }

  const errores = []
  const filas = []

  lineas.forEach((celdas, i) => {
    if (celdas.every((c) => c.trim() === '')) return

    const fila = { linea: i + 2 }
    columnas.forEach((columna, j) => {
      // Quita el apóstrofo que se añade al exportar para evitar fórmulas.
      fila[columna] = (celdas[j] ?? '').replace(/^'(?=[=+\-@\t\r])/, '').trim()
    })
    fila.seccion = fila.seccion.toLowerCase()

    if (Object.hasOwn(SECCIONES, fila.seccion)) filas.push(fila)
    else errores.push(`Fila ${fila.linea}: la sección "${fila.seccion}" no existe.`)
  })

  if (filas.length > MAXIMO_FILAS) {
    throw new Error(`La copia supera el máximo de ${MAXIMO_FILAS} filas.`)
  }

  const fallo = (fila, mensaje) => {
    errores.push(`Fila ${fila.linea}: ${mensaje}`)
    return null
  }

  // Lectores de cada tipo de celda.
  function texto_(fila, columna, maximo) {
    const valor = fila[columna]
    if (valor.length > maximo) {
      return fallo(fila, `"${columna}" supera los ${maximo} caracteres.`)
    }
    return valor || null
  }

  const nombre = (fila) =>
    texto_(fila, 'nombre', 100) ?? fallo(fila, 'falta el nombre.')

  function fecha(fila, columna = 'fecha', obligatoria = true) {
    const valor = fila[columna]
    if (!valor && !obligatoria) return null

    // Admite también el formato día/mes/año que usa Excel.
    const partes = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    const iso = partes
      ? `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}`
      : valor
    const comprobada = new Date(`${iso}T00:00:00Z`)

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
      Number.isNaN(comprobada.getTime()) ||
      !comprobada.toISOString().startsWith(iso)
    ) {
      return fallo(fila, `la fecha "${valor}" de "${columna}" no es válida.`)
    }
    return iso
  }

  function importe(fila, esValido = (n) => n > 0) {
    const valor = fila.importe
    const numero = Number(valor.replace(',', '.'))

    if (!/^-?\d{1,10}([.,]\d{1,2})?$/.test(valor) || !esValido(numero)) {
      return fallo(fila, `el importe "${valor}" no es válido.`)
    }
    return numero
  }

  function siNo(fila, columna) {
    const valor = fila[columna].toLowerCase()
    if (['si', 'sí'].includes(valor)) return true
    if (valor === 'no') return false
    return fallo(fila, `"${columna}" debe ser "si" o "no".`)
  }

  function opcion(fila, columna, opciones) {
    const valor = fila[columna].toLowerCase()
    if (opciones.includes(valor)) return valor
    return fallo(fila, `"${columna}" debe ser ${opciones.join(' o ')}.`)
  }

  const de = (seccion) => filas.filter((f) => f.seccion === seccion)
  const ref = (fila) => fila.id || `fila-${fila.linea}`

  // Buscar el banco, categoría u objetivo al que apunta una fila.
  function buscar(fila, seccion, columnaId, columnaNombre, tipo) {
    const candidatas = de(seccion).filter(
      (x) =>
        (!tipo || x.tipo.toLowerCase() === tipo) &&
        (fila[columnaId]
          ? x.id === fila[columnaId]
          : x.nombre.toLowerCase() === fila[columnaNombre].toLowerCase())
    )

    if (candidatas.length === 1) return ref(candidatas[0])

    return fallo(
      fila,
      `no se encuentra "${fila[columnaNombre]}" en "${columnaNombre}" o está repetido.`
    )
  }

  function sinRepetidos(seccion, clave, mensaje) {
    const vistas = new Set()
    for (const fila of de(seccion)) {
      const valor = clave(fila)
      if (vistas.has(valor)) fallo(fila, mensaje)
      vistas.add(valor)
    }
  }

  sinRepetidos('banco', ref, 'el id del banco está repetido.')
  sinRepetidos('objetivo', ref, 'el id del objetivo está repetido.')
  sinRepetidos(
    'categoria',
    (f) => `${f.tipo}|${f.nombre}`.toLowerCase(),
    'la categoría está repetida.'
  )

  // Datos comunes a los movimientos.
  const movimiento = (fila, maximo = 255) => ({
    banco: buscar(fila, 'banco', 'banco_id', 'banco'),
    fecha: fecha(fila),
    descripcion: texto_(fila, 'descripcion', maximo),
  })

  const datos = {
    bancos: de('banco').map((f) => ({
      ref: ref(f),
      nombre: nombre(f),
      saldo_inicial: importe(f, (n) => n >= 0),
      fecha_inicial: fecha(f),
      permite_ingresos: siNo(f, 'permite_ingresos'),
      permite_gastos: siNo(f, 'permite_gastos'),
      eliminado: siNo(f, 'archivado'),
    })),
    categorias: de('categoria').map((f) => ({
      ref: ref(f),
      nombre: nombre(f),
      tipo: opcion(f, 'tipo', ['ingreso', 'gasto']),
    })),
    objetivos: de('objetivo').map((f) => {
      const configurado = siNo(f, 'configurado')
      const fondo = siNo(f, 'fondo_emergencia')
      if (fondo && f.nombre !== 'Fondo de emergencia') {
        fallo(f, 'el fondo de emergencia debe llamarse "Fondo de emergencia".')
      }
      return {
        ref: ref(f),
        nombre: nombre(f),
        cantidad_objetivo: importe(f, (n) => (configurado ? n > 0 : n >= 0)),
        fecha_objetivo: fecha(f, 'fecha_objetivo', false),
        es_fondo_emergencia: fondo,
        configurado,
      }
    }),
    presupuestos: de('presupuesto').map((f) => ({
      categoria: buscar(f, 'categoria', 'categoria_id', 'categoria', 'gasto'),
      limite: importe(f),
      periodo: opcion(f, 'periodo', ['mensual', 'anual']),
    })),
    registros: de('registro').map((f) => {
      const tipo = opcion(f, 'tipo', ['ingreso', 'gasto'])
      return {
        ...movimiento(f),
        tipo,
        categoria: buscar(f, 'categoria', 'categoria_id', 'categoria', tipo),
        importe: importe(f),
      }
    }),
    aportaciones: de('aportacion').map((f) => ({
      ...movimiento(f),
      objetivo: buscar(f, 'objetivo', 'objetivo_id', 'objetivo'),
      importe: importe(f),
    })),
    inversiones: de('inversion').map((f) => ({
      ...movimiento(f),
      importe: importe(f),
    })),
    traspasos: de('traspaso').map((f) => {
      const origen = movimiento(f, 250)
      const destino = buscar(f, 'banco', 'banco_destino_id', 'banco_destino')
      if (destino && destino === origen.banco) {
        fallo(f, 'el banco de origen y el de destino son el mismo.')
      }
      return { ...origen, banco_destino: destino, importe: importe(f) }
    }),
    ajustes: de('ajuste').map((f) => ({
      ...movimiento(f),
      importe: importe(f, (n) => n !== 0),
    })),
  }

  sinRepetidos(
    'presupuesto',
    (f) => `${f.categoria_id || f.categoria}|${f.periodo}`.toLowerCase(),
    'el presupuesto está repetido.'
  )

  if (de('objetivo').filter((f) => /^s[ií]$/i.test(f.fondo_emergencia)).length > 1) {
    errores.push('Hay más de un fondo de emergencia.')
  }

  if (errores.length) {
    const resto = errores.length - 8
    throw new Error(
      [...errores.slice(0, 8), ...(resto > 0 ? [`...y ${resto} errores más.`] : [])]
        .join('\n')
    )
  }

  if (!filas.length) throw new Error('El fichero no contiene datos.')

  return datos
}

// Comprobar que la cuenta está vacía (la base de datos lo vuelve a verificar).
async function comprobarCuentaVacia() {
  const [bancos, categorias, objetivos] = await Promise.all([
    supabase.from('bancos').select('id').limit(1),
    supabase.from('categorias').select('id').limit(1),
    supabase
      .from('objetivos')
      .select('id')
      .or('es_fondo_emergencia.eq.false,configurado.eq.true')
      .limit(1),
  ])
  const respuestas = [bancos, categorias, objetivos]

  if (respuestas.some((r) => r.error)) {
    throw new Error('No se ha podido comprobar tu cuenta. Inténtalo de nuevo.')
  }

  if (respuestas.some((r) => r.data.length > 0)) {
    throw new Error(
      'Esta cuenta ya tiene datos. Solo se puede restaurar en una cuenta vacía.'
    )
  }
}

// Leer y validar el fichero elegido, sin guardar nada todavía.
export async function prepararRestauracion(fichero) {
  if (fichero.size > MAXIMO_BYTES) {
    throw new Error('El fichero es demasiado grande (máximo 2 MB).')
  }

  let texto
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(
      await fichero.arrayBuffer()
    )
  } catch {
    throw new Error('Guarda el fichero con codificación "CSV UTF-8".')
  }

  const datos = interpretarCopia(texto)
  await comprobarCuentaVacia()

  return datos
}

export async function restaurarCopia(datos) {
  const { error } = await supabase.rpc('restaurar_copia', { p_datos: datos })

  if (!error) return

  if (error.code === 'P0001') throw new Error(error.message)

  console.error('Error al restaurar la copia:', error)
  throw new Error('No se ha podido restaurar la copia. No se ha guardado nada.')
}