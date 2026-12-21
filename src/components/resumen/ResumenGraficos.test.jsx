import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import ResumenGraficos from './ResumenGraficos'

const MESES = ['Ene', 'Feb', 'Mar', 'Abr']

const datos = MESES.map((etiqueta, indice) => ({
  clave: `2026-0${indice + 1}`,
  etiqueta,
  ingresos: indice === 1 ? 2000 : 1500,
  gastos: 400 * (indice + 1),
  balance: 1100 - 400 * indice,
  ahorro: indice * 100,
  inversion: 0
}))

describe('ResumenGraficos', () => {
  it('muestra los porcentajes de cada categoría', () => {
    render(
      <ResumenGraficos
        datos={datos}
        etiquetaPeriodo="2026"
        categorias={{
          ingresos: [{ nombre: 'Nómina', importe: 3000 }],
          gastos: [
            { nombre: 'Hipoteca', importe: 600 },
            { nombre: 'Gas', importe: 200 },
            { nombre: 'Farmacia', importe: 200 }
          ]
        }}
      />
    )

    expect(screen.getByText('Nómina · 100%')).toBeTruthy()
    expect(screen.getByText('Hipoteca · 60%')).toBeTruthy()
    expect(screen.getByText('Gas · 20%')).toBeTruthy()
  })

  it('agrupa en "Otras" las categorías que no caben en la leyenda', () => {
    const muchas = Array.from({ length: 10 }, (_, i) => ({
      nombre: `Categoría ${i + 1}`,
      importe: 100 - i
    }))

    render(
      <ResumenGraficos
        datos={datos}
        categorias={{ ingresos: [], gastos: muchas }}
      />
    )

    expect(screen.getByText(/^Otras · /)).toBeTruthy()
    expect(screen.queryByText(/^Categoría 10 · /)).toBeNull()
  })

  it('avisa cuando no hay ingresos ni gastos', () => {
    render(
      <ResumenGraficos
        datos={datos}
        categorias={{ ingresos: [], gastos: [] }}
      />
    )

    expect(screen.getByText('No hay ingresos en este periodo.')).toBeTruthy()
    expect(screen.getByText('No hay gastos en este periodo.')).toBeTruthy()
  })

  it('dibuja los tres gráficos de evolución con su periodo', () => {
    render(
      <ResumenGraficos
        datos={datos}
        etiquetaPeriodo="2026"
        categorias={{ ingresos: [], gastos: [] }}
      />
    )

    expect(screen.getByRole('img', { name: 'Ingresos y gastos, 2026' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Balance, 2026' })).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Ahorro e inversión, 2026' })).toBeTruthy()
  })

  it('no falla con un solo punto ni con todo a cero', () => {
    const vacio = [
      { clave: '2026-01-01', etiqueta: '1', ingresos: 0, gastos: 0, balance: 0, ahorro: 0, inversion: 0 }
    ]

    render(<ResumenGraficos datos={vacio} categorias={{ ingresos: [], gastos: [] }} />)

    expect(screen.getAllByRole('img').length).toBe(3)
  })
})