import { beforeEach, describe, expect, it } from 'vitest'
import {
  hayRecuperacionPendiente,
  limpiarRecuperacion,
  marcarRecuperacion,
  marcarSiEsRecuperacion,
  urlEsDeRecuperacion
} from './recuperacion'

beforeEach(() => {
  localStorage.clear()
})

describe('urlEsDeRecuperacion', () => {
  it('detecta type=recovery en el hash', () => {
    expect(
      urlEsDeRecuperacion({
        hash: '#access_token=abc&refresh_token=def&type=recovery',
        search: ''
      })
    ).toBe(true)
  })

  it('detecta type=recovery en la query', () => {
    expect(
      urlEsDeRecuperacion({ hash: '', search: '?type=recovery' })
    ).toBe(true)
  })

  it('no marca un acceso normal ni otros tipos de enlace', () => {
    expect(urlEsDeRecuperacion({ hash: '', search: '' })).toBe(false)
    expect(
      urlEsDeRecuperacion({ hash: '#access_token=abc&type=signup', search: '' })
    ).toBe(false)
  })
})

describe('marca de recuperación', () => {
  it('se guarda al entrar desde el enlace', () => {
    marcarSiEsRecuperacion({ hash: '#type=recovery', search: '' })
    expect(hayRecuperacionPendiente()).toBe(true)
  })

  it('no se guarda en un acceso normal', () => {
    marcarSiEsRecuperacion({ hash: '', search: '' })
    expect(hayRecuperacionPendiente()).toBe(false)
  })

  it('se puede marcar a mano y limpiar', () => {
    marcarRecuperacion()
    expect(hayRecuperacionPendiente()).toBe(true)
    limpiarRecuperacion()
    expect(hayRecuperacionPendiente()).toBe(false)
  })
})