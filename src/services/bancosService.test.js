import { beforeEach, describe, expect, it, vi } from 'vitest'

// Se sustituye el cliente de Supabase por uno de pruebas.
vi.mock('../lib/supabase', () => ({
  supabase: { from: vi.fn(), rpc: vi.fn() }
}))

import { supabase } from '../lib/supabase'
import {
  listarBancos,
  crearBanco,
  eliminarBanco,
  ajustarSaldoBanco
} from './bancosService'

// Devuelve una cadena de consulta que termina resolviendo con "resultado".
function consulta(resultado) {
  const cadena = {
    select: vi.fn(() => cadena),
    eq: vi.fn(() => cadena),
    order: vi.fn(() => Promise.resolve(resultado)),
    insert: vi.fn(() => cadena),
    single: vi.fn(() => Promise.resolve(resultado))
  }
  return cadena
}

const bancoValido = {
  nombre: 'OpenBank',
  saldo_inicial: '100',
  fecha_inicial: '2026-01-01',
  permite_ingresos: true,
  permite_gastos: true
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('listarBancos', () => {
  it('lee los saldos de la vista y convierte los importes a número', async () => {
    const cadena = consulta({
      data: [
        { id: 1, nombre: 'A', saldo_inicial: '100.00', saldo_actual: '262.13' }
      ],
      error: null
    })
    supabase.from.mockReturnValue(cadena)

    const bancos = await listarBancos()

    expect(supabase.from).toHaveBeenCalledWith('v_saldos_bancos')
    expect(cadena.eq).toHaveBeenCalledWith('eliminado', false)
    expect(bancos[0].saldo_actual).toBe(262.13)
    expect(bancos[0].saldo_inicial).toBe(100)
  })

  it('devuelve una lista vacía si no hay bancos', async () => {
    supabase.from.mockReturnValue(consulta({ data: null, error: null }))

    expect(await listarBancos()).toEqual([])
  })
})

describe('crearBanco', () => {
  it.each([
    [{ nombre: '  ' }, /nombre del banco es obligatorio/],
    [{ saldo_inicial: '' }, /saldo inicial válido/],
    [{ saldo_inicial: '-5' }, /no puede ser negativo/],
    [{ fecha_inicial: '' }, /fecha inicial es obligatoria/],
    [
      { permite_ingresos: false, permite_gastos: false },
      /permitir ingresos, gastos o ambos/
    ]
  ])('rechaza datos no válidos %j', async (cambio, mensaje) => {
    await expect(
      crearBanco({ ...bancoValido, ...cambio })
    ).rejects.toThrow(mensaje)

    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('guarda el nombre sin espacios sobrantes', async () => {
    const cadena = consulta({ data: { id: 1 }, error: null })
    supabase.from.mockReturnValue(cadena)

    await crearBanco({ ...bancoValido, nombre: '  OpenBank  ' })

    expect(cadena.insert).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'OpenBank', saldo_inicial: 100 })
    )
  })
})

describe('eliminarBanco', () => {
  it('archiva el banco mediante la función de la base de datos', async () => {
    supabase.rpc.mockResolvedValue({ error: null })

    await eliminarBanco('7')

    expect(supabase.rpc).toHaveBeenCalledWith('archivar_banco', { p_banco: 7 })
  })

  it('rechaza un identificador no válido', async () => {
    await expect(eliminarBanco(undefined)).rejects.toThrow(/no es válido/)
    expect(supabase.rpc).not.toHaveBeenCalled()
  })

  it('muestra el mensaje de la base de datos cuando el saldo no es 0', async () => {
    supabase.rpc.mockResolvedValue({
      error: {
        code: 'P0001',
        message: 'No puedes eliminar una cuenta con saldo distinto de 0.'
      }
    })

    await expect(eliminarBanco(7)).rejects.toThrow(
      'No puedes eliminar una cuenta con saldo distinto de 0.'
    )
  })
})

describe('ajustarSaldoBanco', () => {
  it('envía el saldo real, la fecha y el motivo', async () => {
    supabase.rpc.mockResolvedValue({ error: null })

    await ajustarSaldoBanco(4, '140.5', '2026-12-20', '  Comisión  ')

    expect(supabase.rpc).toHaveBeenCalledWith('ajustar_saldo', {
      p_banco: 4,
      p_saldo_real: 140.5,
      p_fecha: '2026-12-20',
      p_motivo: 'Comisión'
    })
  })

  it('envía null cuando no hay motivo', async () => {
    supabase.rpc.mockResolvedValue({ error: null })

    await ajustarSaldoBanco(4, 10, '2026-12-20')

    expect(supabase.rpc.mock.calls[0][1].p_motivo).toBeNull()
  })

  it.each([
    [[null, 10, '2026-12-20'], /banco seleccionado no es válido/],
    [[4, '', '2026-12-20'], /saldo real válido/],
    [[4, 'abc', '2026-12-20'], /saldo real válido/],
    [[4, 10, ''], /fecha del ajuste/]
  ])('rechaza argumentos no válidos %j', async (argumentos, mensaje) => {
    await expect(ajustarSaldoBanco(...argumentos)).rejects.toThrow(mensaje)
    expect(supabase.rpc).not.toHaveBeenCalled()
  })
})