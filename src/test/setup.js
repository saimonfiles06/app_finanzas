import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Limpia lo que cada prueba haya dibujado en pantalla.
afterEach(() => {
  cleanup()
})