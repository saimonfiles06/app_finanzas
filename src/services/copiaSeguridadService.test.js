import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: { from: vi.fn() }
}))

import { supabase } from '../lib/supabase'
import { generarCsv, obtenerFilasCopia } from './copiaSeguridadService'

function simularTablas(tablas, error = null) {
  supabase.from.mockImplementation((tabla) => {
    const cadena = {
      select: vi.fn(() => cadena),
      eq: vi.fn(() => cadena),
      order: vi.fn(() => cadena),
      range: vi.fn((desde, hasta) =>
        Promise.resolve({
          data: (tablas[tabla] || []).slice(desde, hasta + 1),
          error
        })
      )
    }
    return cadena
  })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('generarCsv', () => {
  it('escapa separadores, comillas y fórmulas, y usa coma decimal', () => {
    const [, linea] = generarCsv([
      { seccion: 'registro', importe: -12.5, descripcion: 'a;"b"' },
    ]).split('\r\n')

    expect(linea).toContain(';-12,5;')
    expect(linea).toContain(';"a;""b""";')
    expect(generarCsv([{ nombre: '=1+1' }])).toContain("'=1+1")
  })
})

describe('obtenerFilasCopia', () => {
  it('añade los nombres y lee más de 1000 registros', async () => {
    simularTablas({
      bancos: [{ id: 1, nombre: 'Caja', saldo_inicial: '10.00' }],
      categorias: [{ id: 2, nombre: 'Comida', tipo: 'gasto' }],
      registros: Array.from({ length: 1001 }, (_, i) => ({
        id: i,
        banco_id: 1,
        categoria_id: 2,
        tipo: 'gasto',
        importe: '3.50',
        fecha: '2026-01-01',
      })),
    })

    const registros = (await obtenerFilasCopia()).filter(
      (f) => f.seccion === 'registro'
    )

    expect(registros).toHaveLength(1001)
    expect(registros[0]).toMatchObject({
      banco: 'Caja',
      categoria: 'Comida',
      importe: 3.5,
    })
  })

  it('falla si no puede leer una tabla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    simularTablas({}, { message: 'fallo' })

    await expect(obtenerFilasCopia()).rejects.toThrow(/copia de seguridad/)
  })
})