import { describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({ supabase: {} }))

import { generarCsv } from './copiaSeguridadService'
import { interpretarCopia } from './restaurarCopiaService'

const BANCO = {
  seccion: 'banco',
  id: 1,
  nombre: 'Caja',
  fecha: '2026-01-01',
  importe: 10,
  permite_ingresos: true,
  permite_gastos: true,
  archivado: false,
}

describe('interpretarCopia', () => {
  it('admite las fechas de Excel', () => {
    const datos = interpretarCopia(
      generarCsv([{ ...BANCO, fecha: '5/3/2026', importe: 10.5 }])
    )

    expect(datos.bancos[0]).toMatchObject({
      fecha_inicial: '2026-03-05',
      saldo_inicial: 10.5,
    })
  })

  it('indica la fila que tiene el error', () => {
    const csv = generarCsv([
      BANCO,
      { seccion: 'inversion', banco: 'Otro', fecha: '2026-02-30', importe: -1 },
    ])

    expect(() => interpretarCopia(csv)).toThrow(/Fila 3/)
  })

  it('rechaza un fichero que no es una copia', () => {
    expect(() => interpretarCopia('a;b\n1;2')).toThrow(/Faltan las columnas/)
  })
})