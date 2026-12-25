import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({ supabase: { from: vi.fn() } }))

import { supabase } from '../lib/supabase'
import {
  analizar,
  importarRegistros,
  interpretarRegistros,
  PLANTILLA,
  resumir,
} from './importarRegistrosService'

const BANCOS = [
  {
    id: 1,
    nombre: 'Mi banco',
    saldo_actual: 10,
    fecha_inicial: '2026-01-01',
    permite_ingresos: true,
    permite_gastos: true,
  },
]
const CATEGORIAS = [{ id: 5, nombre: 'Comida', tipo: 'gasto' }]

const analisis = (existentes = []) =>
  analizar(interpretarRegistros(PLANTILLA), BANCOS, CATEGORIAS, existentes)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('interpretarRegistros', () => {
  it('lee la plantilla y los importes con miles', () => {
    const filas = interpretarRegistros(PLANTILLA.replace('1500,00', '1.500,25'))

    expect(filas[0]).toMatchObject({ fecha: '2026-12-01', importe: 1500.25 })
    expect(filas).toHaveLength(2)
  })

  it('de una copia de seguridad solo toma los ingresos y gastos', () => {
    const filas = interpretarRegistros(
      'seccion;fecha;tipo;importe;banco;categoria\n' +
        'banco;2026-01-01;;10;;\n' +
        'registro;2026-01-02;gasto;5;Mi banco;Comida'
    )

    expect(filas).toHaveLength(1)
  })

  it('indica la fila que tiene errores', () => {
    expect(() =>
      interpretarRegistros(PLANTILLA.replace('42,50', '-42,50'))
    ).toThrow(/Fila 3/)
  })
})

describe('analizar y resumir', () => {
  it('detecta repetidos, categorías nuevas y saldos', () => {
    const guardado = {
      fecha: '2026-12-03',
      tipo: 'gasto',
      importe: '42.50',
      banco_id: 1,
      descripcion: 'Supermercado',
      categoria: { nombre: 'Comida' },
    }
    const resumen = resumir(analisis([guardado]), false)

    expect(resumen.repetidos).toBe(1)
    expect(resumen.nuevasCategorias).toEqual([
      { nombre: 'Nómina', tipo: 'ingreso' },
    ])
    expect(resumen.saldos[0]).toMatchObject({ antes: 10, despues: 1510 })
  })

  it('pide crear los bancos que no existen', () => {
    expect(() =>
      analizar(interpretarRegistros(PLANTILLA), [], CATEGORIAS, [])
    ).toThrow(/Crea antes el banco/)
  })
})

describe('importarRegistros', () => {
  it('inserta primero los ingresos y deshace las categorías si falla', async () => {
    const insert = vi.fn().mockResolvedValue({
      error: { code: 'P0001', message: 'Saldo insuficiente.' },
    })
    const borrar = vi.fn().mockResolvedValue({})
    supabase.from.mockImplementation((tabla) =>
      tabla === 'registros'
        ? { insert }
        : {
            insert: () => ({
              select: () =>
                Promise.resolve({
                  data: [{ id: 6, nombre: 'Nómina', tipo: 'ingreso' }],
                  error: null,
                }),
            }),
            delete: () => ({ in: borrar }),
          }
    )

    await expect(importarRegistros(analisis(), false)).rejects.toThrow(
      /No se ha importado nada/
    )
    expect(insert.mock.calls[0][0].map((r) => r.categoria_id)).toEqual([6, 5])
    expect(borrar).toHaveBeenCalledWith('id', [6])
  })
})