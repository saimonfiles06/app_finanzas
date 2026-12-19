import { supabase } from '../lib/supabase'

const CAMPOS_BANCO = `
  id,
  nombre,
  saldo_inicial,
  fecha_inicial,
  permite_ingresos,
  permite_gastos,
  eliminado,
  fecha_creacion
`

// Validar los datos del banco.
function validarBanco(datos) {
  if (!datos.nombre || !datos.nombre.trim()) {
    throw new Error('El nombre del banco es obligatorio.')
  }

  if (
    datos.saldo_inicial === '' ||
    datos.saldo_inicial === null ||
    datos.saldo_inicial === undefined ||
    !Number.isFinite(Number(datos.saldo_inicial))
  ) {
    throw new Error('Introduce un saldo inicial válido.')
  }

  if (Number(datos.saldo_inicial) < 0) {
    throw new Error('El saldo inicial no puede ser negativo.')
  }

  if (!datos.fecha_inicial) {
    throw new Error('La fecha inicial es obligatoria.')
  }

  if (!datos.permite_ingresos && !datos.permite_gastos) {
    throw new Error(
      'El banco debe permitir ingresos, gastos o ambos.'
    )
  }
}

// Gestionar errores de Supabase.
function gestionarError(error) {
  switch (error.code) {
    case '23505':
      throw new Error('Ya existe un registro con esos datos.')

    case '23503':
      throw new Error(
        'No se puede realizar la operación porque existen registros relacionados.'
      )

    case '42501':
      throw new Error(
        'No tienes permisos para realizar esta operación.'
      )

    case 'P0001':
      throw new Error(error.message)

    default:
      console.error('Error en bancos:', error)
      throw new Error(
        'Ha ocurrido un error al gestionar los bancos.'
      )
  }
}

// Convertir importes a céntimos para evitar errores de precisión.
function convertirACentimos(importe) {
  return Math.round(Number(importe) * 100)
}

// Listar bancos activos y calcular su saldo actual.
export async function listarBancos() {
  const { data: bancos, error: errorBancos } = await supabase
    .from('bancos')
    .select(CAMPOS_BANCO)
    .eq('eliminado', false)
    .order('nombre', { ascending: true })

  if (errorBancos) gestionarError(errorBancos)

  if (!bancos || bancos.length === 0) {
    return []
  }

  // Obtener todos los movimientos bancarios del usuario.
  const { data: movimientos, error: errorMovimientos } = await supabase
    .from('movimientos_bancos')
    .select('banco_id, importe')

  if (errorMovimientos) gestionarError(errorMovimientos)

  // Agrupar los importes por banco.
  const saldosMovimientos = new Map()

  movimientos.forEach((movimiento) => {
    const bancoId = String(movimiento.banco_id)
    const importeCentimos = convertirACentimos(movimiento.importe)

    const acumulado = saldosMovimientos.get(bancoId) || 0

    saldosMovimientos.set(
      bancoId,
      acumulado + importeCentimos
    )
  })

  // Calcular el saldo actual de cada banco.
  return bancos.map((banco) => {
    const saldoInicialCentimos = convertirACentimos(
      banco.saldo_inicial
    )

    const movimientosCentimos =
      saldosMovimientos.get(String(banco.id)) || 0

    const saldoActualCentimos =
      saldoInicialCentimos + movimientosCentimos

    return {
      ...banco,
      saldo_actual: saldoActualCentimos / 100
    }
  })
}

// Crear un banco.
export async function crearBanco(datos) {
  validarBanco(datos)

  const { data, error } = await supabase
    .from('bancos')
    .insert({
      nombre: datos.nombre.trim(),
      saldo_inicial: Number(datos.saldo_inicial),
      fecha_inicial: datos.fecha_inicial,
      permite_ingresos: datos.permite_ingresos,
      permite_gastos: datos.permite_gastos
    })
    .select(CAMPOS_BANCO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Actualizar un banco.
export async function actualizarBanco(id, datos) {
  validarBanco(datos)

  const { data, error } = await supabase
    .from('bancos')
    .update({
      nombre: datos.nombre.trim(),
      saldo_inicial: Number(datos.saldo_inicial),
      fecha_inicial: datos.fecha_inicial,
      permite_ingresos: datos.permite_ingresos,
      permite_gastos: datos.permite_gastos
    })
    .eq('id', id)
    .eq('eliminado', false)
    .select(CAMPOS_BANCO)
    .single()

  if (error) gestionarError(error)

  return data
}

// Archivar un banco (solo si su saldo es 0). La validación final la hace la base de datos.
export async function eliminarBanco(id) {
  if (!id || !Number.isFinite(Number(id))) {
    throw new Error('El banco seleccionado no es válido.')
  }

  const { error } = await supabase.rpc('archivar_banco', {
    p_banco: Number(id)
  })

  if (error) gestionarError(error)
}

// Ajustar el saldo de un banco al saldo real indicado.
export async function ajustarSaldoBanco(bancoId, saldoReal, fecha, motivo = '') {
  if (!bancoId || !Number.isFinite(Number(bancoId))) {
    throw new Error('El banco seleccionado no es válido.')
  }

  if (
    saldoReal === '' ||
    saldoReal === null ||
    saldoReal === undefined ||
    !Number.isFinite(Number(saldoReal))
  ) {
    throw new Error('Introduce un saldo real válido.')
  }

  if (!fecha) {
    throw new Error('Selecciona la fecha del ajuste.')
  }

  const { error } = await supabase.rpc('ajustar_saldo', {
    p_banco: Number(bancoId),
    p_saldo_real: Number(saldoReal),
    p_fecha: fecha,
    p_motivo: motivo ? String(motivo).trim() : null
  })

  if (error) gestionarError(error)
}