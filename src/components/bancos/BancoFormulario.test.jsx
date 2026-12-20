import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import BancoFormulario from './BancoFormulario'

const openbank = {
  nombre: 'OpenBank',
  saldo_inicial: 267.13,
  fecha_inicial: '2026-12-19',
  permite_ingresos: true,
  permite_gastos: false
}

const myinvestor = {
  nombre: 'MyInvestor',
  saldo_inicial: 3968.79,
  fecha_inicial: '2026-11-01',
  permite_ingresos: false,
  permite_gastos: true
}

function formulario(banco) {
  return (
    <BancoFormulario banco={banco} onGuardar={vi.fn()} onCancelar={vi.fn()} />
  )
}

describe('BancoFormulario', () => {
  it('abre vacío al crear un banco', () => {
    render(formulario(null))

    expect(screen.getByLabelText('Nombre del banco').value).toBe('')
    expect(screen.getByLabelText('Saldo inicial (€)').value).toBe('0')
  })

  it('abre con los datos del banco al editarlo', () => {
    render(formulario(openbank))

    expect(screen.getByLabelText('Nombre del banco').value).toBe('OpenBank')
    expect(screen.getByLabelText('Saldo inicial (€)').value).toBe('267.13')
    expect(screen.getByLabelText('Fecha del saldo inicial').value).toBe(
      '2026-12-19'
    )
  })

  it('carga los datos nuevos si cambia el banco que se edita', () => {
    const { rerender } = render(formulario(openbank))

    rerender(formulario(myinvestor))

    expect(screen.getByLabelText('Nombre del banco').value).toBe('MyInvestor')
    expect(screen.getByLabelText('Saldo inicial (€)').value).toBe('3968.79')
    expect(screen.getByLabelText('Fecha del saldo inicial').value).toBe(
      '2026-11-01'
    )
  })
})