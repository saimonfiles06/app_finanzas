import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import './SelectorTema.css'

function ponerTema(tema) {
  document.documentElement.dataset.theme = tema
}

export default function SelectorTema() {
  const [tema, setTema] = useState(
    document.documentElement.dataset.theme || 'light'
  )
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function aplicar(nuevo) {
    setTema(nuevo)
    ponerTema(nuevo)
  }

  async function elegir(nuevo) {
    const anterior = tema
    setError('')
    setGuardando(true)
    aplicar(nuevo)

    const { error } = await supabase.auth.updateUser({ data: { tema: nuevo } })
    if (error) {
      aplicar(anterior)
      setError('No se ha podido guardar la preferencia.')
    }
    setGuardando(false)
  }

  return (
    <div className="selector-tema">
      <label>
        Modo oscuro
        <input
          type="checkbox"
          role="switch"
          checked={tema === 'dark'}
          disabled={guardando}
          onChange={(e) => elegir(e.target.checked ? 'dark' : 'light')}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}