import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import AjusteSaldoFormulario from './AjusteSaldoFormulario'

const banco = { id: 4, nombre: 'OpenBank', saldo_actual: 100 }

function dibujar(props = {}) {
  const onGuardar = vi.fn().mockResolvedValue()
  const onCancelar = vi.fn()

  render(
    <AjusteSaldoFormulario
      banco={banco}
      onGuardar={onGuardar}
      onCancelar={onCancelar}
      {...props}
    />
  )

  return { onGuardar, onCancelar }
}

describe('AjusteSaldoFormulario', () => {
  it('empieza con el saldo actual y no deja guardar sin diferencia', () => {
    dibujar()

    expect(screen.getByLabelText('Saldo real (€)').value).toBe('100.00')
    expect(
      screen.getByRole('button', { name: 'Ajustar saldo' }).disabled
    ).toBe(true)
  })

  it('muestra la diferencia con signo al cambiar el saldo real', () => {
    dibujar()

    fireEvent.change(screen.getByLabelText('Saldo real (€)'), {
      target: { value: '80' }
    })

    expect(screen.getByText(/-20,00/)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Saldo real (€)'), {
      target: { value: '130.5' }
    })

    expect(screen.getByText(/\+30,50/)).toBeTruthy()
  })

  it('envía el saldo real, la fecha y el motivo', async () => {
    const { onGuardar } = dibujar()

    fireEvent.change(screen.getByLabelText('Saldo real (€)'), {
      target: { value: '80' }
    })
    fireEvent.change(screen.getByLabelText('Fecha del ajuste'), {
      target: { value: '2026-12-20' }
    })
    fireEvent.change(screen.getByLabelText('Motivo (opcional)'), {
      target: { value: '  Comisión  ' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar saldo' }))

    await waitFor(() => expect(onGuardar).toHaveBeenCalledTimes(1))
    expect(onGuardar).toHaveBeenCalledWith({
      saldo_real: 80,
      fecha: '2026-12-20',
      motivo: 'Comisión'
    })
  })

  it('muestra el error si el guardado falla', async () => {
    dibujar({
      onGuardar: vi.fn().mockRejectedValue(new Error('No se pudo ajustar'))
    })

    fireEvent.change(screen.getByLabelText('Saldo real (€)'), {
      target: { value: '80' }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ajustar saldo' }))

    expect((await screen.findByRole('alert')).textContent).toContain(
      'No se pudo ajustar'
    )
  })
})