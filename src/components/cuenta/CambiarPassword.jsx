import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import CampoPassword from './CampoPassword'
import './CambiarPassword.css'

export default function CambiarPassword({ email }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  function mostrarError(texto) {
    setAviso({ tipo: 'error', texto })
    setEnviando(false)
  }

  async function enviar(e) {
    e.preventDefault()
    setAviso(null)

    if (nueva !== repetir) {
      mostrarError('Las contraseñas nuevas no coinciden.')
      return
    }
    if (nueva === actual) {
      mostrarError('La nueva contraseña debe ser distinta de la actual.')
      return
    }

    setEnviando(true)

    // Se comprueba la contraseña actual antes de cambiarla
    const { error: errorActual } = await supabase.auth.signInWithPassword({
      email,
      password: actual,
    })
    if (errorActual) {
      mostrarError(
        errorActual.code === 'invalid_credentials'
          ? 'La contraseña actual no es correcta.'
          : 'No se ha podido comprobar la contraseña. Inténtalo de nuevo.'
      )
      return
    }

    const { error } = await supabase.auth.updateUser({
      password: nueva,
      current_password: actual,
    })
    if (error) {
      mostrarError(
        error.code === 'weak_password'
          ? 'La nueva contraseña es demasiado débil.'
          : 'No se ha podido actualizar la contraseña. Inténtalo de nuevo.'
      )
      return
    }

    setActual('')
    setNueva('')
    setRepetir('')
    setAviso({ tipo: 'exito', texto: 'Contraseña actualizada.' })
    setEnviando(false)
  }

  return (
    <form className="cambiar-password" onSubmit={enviar}>
      <CampoPassword
        id="password-actual"
        etiqueta="Contraseña actual"
        value={actual}
        onChange={(e) => setActual(e.target.value)}
        autoComplete="current-password"
        required
      />
      <CampoPassword
        id="password-nueva"
        etiqueta="Nueva contraseña"
        value={nueva}
        onChange={(e) => setNueva(e.target.value)}
        autoComplete="new-password"
        minLength={12}
        required
      />
      <CampoPassword
        id="password-repetir"
        etiqueta="Repite la nueva contraseña"
        value={repetir}
        onChange={(e) => setRepetir(e.target.value)}
        autoComplete="new-password"
        minLength={12}
        required
      />

      {aviso && (
        <p
          className={`cambiar-password-aviso ${aviso.tipo}`}
          role={aviso.tipo === 'error' ? 'alert' : 'status'}
        >
          {aviso.texto}
        </p>
      )}

      <button type="submit" className="boton" disabled={enviando}>
        {enviando ? 'Actualizando...' : 'Cambiar contraseña'}
      </button>
    </form>
  )
}