import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { supabase } from '../lib/supabase'
import { obtenerAnalisisIngresosGastos } from './analisisIngresosGastosService'

// Cadena de consulta que devuelve los mismos registros en cualquier periodo.
function cadena(registros) {
  const c = {
    select: vi.fn(() => c),
    in: vi.fn(() => c),
    gte: vi.fn(() => c),
    lt: vi.fn(() => c),
    order: vi.fn(() => c),
    eq: vi.fn(() => c),
    range: vi.fn(() => Promise.resolve({ data: registros, error: null }))
  }
  return c
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('obtenerAnalisisIngresosGastos', () => {
  it('filtra por categoría y por banco en el periodo actual y el anterior', async () => {
    const consulta = cadena([])
    supabase.from.mockReturnValue(consulta)

    await obtenerAnalisisIngresosGastos({
      rango: 'mensual',
      periodo: '2026-12',
      bancoId: '4',
      categoriaId: '9'
    })

    // Dos consultas (actual y anterior), cada una con ambos filtros.
    expect(consulta.eq).toHaveBeenCalledTimes(4)
    expect(consulta.eq).toHaveBeenCalledWith('banco_id', '4')
    expect(consulta.eq).toHaveBeenCalledWith('categoria_id', '9')
  })

  it('no filtra si no se elige ni banco ni categoría', async () => {
    const consulta = cadena([])
    supabase.from.mockReturnValue(consulta)

    await obtenerAnalisisIngresosGastos({ rango: 'anual', periodo: '2026' })

    expect(consulta.eq).not.toHaveBeenCalled()
  })

  it('suma por categoría y calcula los porcentajes', async () => {
    supabase.from.mockReturnValue(
      cadena([
        { importe: '300', tipo: 'gasto', categoria_id: 1, categoria: { nombre: 'Hipoteca' } },
        { importe: '100', tipo: 'gasto', categoria_id: 2, categoria: { nombre: 'Gas' } },
        { importe: '1000', tipo: 'ingreso', categoria_id: 3, categoria: { nombre: 'Nómina' } }
      ])
    )

    const analisis = await obtenerAnalisisIngresosGastos({
      rango: 'anual',
      periodo: '2026'
    })

    expect(analisis.gastos).toBe(400)
    expect(analisis.balance).toBe(600)
    expect(analisis.categoriasGastos[0]).toMatchObject({
      nombre: 'Hipoteca',
      porcentaje: 75
    })
  })
})