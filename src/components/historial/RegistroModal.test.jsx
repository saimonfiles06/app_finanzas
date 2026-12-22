import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

vi.mock('../../services/bancosService', () => ({
  listarBancos: vi.fn().mockResolvedValue([])
}))
vi.mock('../../services/categoriasService', () => ({
  listarCategorias: vi.fn().mockResolvedValue([])
}))
vi.mock('../../services/registrosService', () => ({
  crearRegistro: vi.fn()
}))

import RegistroModal from './RegistroModal'

describe('RegistroModal', () => {
  const onCerrar = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  function dibujar() {
    render(<RegistroModal onGuardado={vi.fn()} onCerrar={onCerrar} />)
  }

  it('se muestra como ventana con el título "Nuevo registro"', async () => {
    dibujar()

    expect(
      screen.getByRole('dialog', { name: 'Nuevo registro' })
    ).toBeTruthy()
    await screen.findByRole('dialog')
  })

  it('se cierra con el botón ×, con Escape y al pulsar fuera', () => {
    dibujar()

    fireEvent.click(screen.getByLabelText('Cerrar formulario'))
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement)

    expect(onCerrar).toHaveBeenCalledTimes(3)
  })
})