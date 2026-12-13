import { useState } from 'react'
import { supabase } from '../lib/supabase'
import './SelectorTema.css'

const TEMAS = [
  { valor: 'light', nombre: 'Claro' },
  { valor: 'dark', nombre: 'Oscuro' },
]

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
    <fieldset className="selector-tema" disabled={guardando}>
      <legend>Modo de visualización</legend>
      {TEMAS.map(({ valor, nombre }) => (
        <label key={valor}>
          <input
            type="radio"
            name="tema"
            checked={tema === valor}
            onChange={() => elegir(valor)}
          />
          {nombre}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  )
}