import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/supabase', () => ({
  supabase: { from: vi.fn(), auth: { getSession: vi.fn() } }
}))

import { supabase } from '../lib/supabase'
import { guardarTema, obtenerTema } from './perfilService'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('obtenerTema', () => {
  function leer(resultado) {
    const cadena = {
      select: vi.fn(() => cadena),
      maybeSingle: vi.fn(() => Promise.resolve(resultado))
    }
    supabase.from.mockReturnValue(cadena)
  }

  it('convierte oscuro en dark', async () => {
    leer({ data: { preferencia_modo: 'oscuro' }, error: null })
    expect(await obtenerTema()).toBe('dark')
    expect(supabase.from).toHaveBeenCalledWith('perfiles')
  })

  it('usa el modo claro si no hay perfil o hay error', async () => {
    leer({ data: null, error: null })
    expect(await obtenerTema()).toBe('light')

    vi.spyOn(console, 'error').mockImplementation(() => {})
    leer({ data: null, error: { message: 'fallo' } })
    expect(await obtenerTema()).toBe('light')
  })
})

describe('guardarTema', () => {
  it('guarda el modo en español para el usuario de la sesión', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'u1' } } }
    })
    const eq = vi.fn().mockResolvedValue({ error: null })
    const update = vi.fn(() => ({ eq }))
    supabase.from.mockReturnValue({ update })

    await guardarTema('dark')

    expect(update).toHaveBeenCalledWith({ preferencia_modo: 'oscuro' })
    expect(eq).toHaveBeenCalledWith('id', 'u1')
  })

  it('rechaza un modo no válido', async () => {
    await expect(guardarTema('rojo')).rejects.toThrow(/no es válido/)
  })
})