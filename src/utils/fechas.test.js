import { afterEach, describe, expect, it, vi } from 'vitest'
import { obtenerFechaActual } from './fechas'

describe('obtenerFechaActual', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('devuelve la fecha local con formato AAAA-MM-DD', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 5, 12, 0, 0))

    expect(obtenerFechaActual()).toBe('2026-01-05')
  })

  it('usa el día local justo después de medianoche', () => {
    vi.useFakeTimers()
    // 00:30 hora local del 21 de diciembre.
    vi.setSystemTime(new Date(2026, 11, 21, 0, 30, 0))

    expect(obtenerFechaActual()).toBe('2026-12-21')
  })

  it('usa el día local justo antes de medianoche', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 20, 23, 59, 0))

    expect(obtenerFechaActual()).toBe('2026-12-20')
  })
})