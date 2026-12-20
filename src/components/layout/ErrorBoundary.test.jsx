import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ErrorBoundary from './ErrorBoundary'

function Roto() {
  throw new Error('fallo de prueba')
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra el contenido si no hay errores', () => {
    render(
      <ErrorBoundary>
        <p>Todo bien</p>
      </ErrorBoundary>
    )

    expect(screen.getByText('Todo bien')).toBeTruthy()
  })

  it('muestra un aviso en lugar de dejar la página en blanco', () => {
    // React escribe el error en la consola; se silencia en esta prueba.
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <div>
        <ErrorBoundary>
          <Roto />
        </ErrorBoundary>
        <p>Menú</p>
      </div>
    )

    expect(screen.getByRole('alert').textContent).toContain(
      'Algo ha salido mal'
    )
    expect(screen.getByText('Menú')).toBeTruthy()
  })
})