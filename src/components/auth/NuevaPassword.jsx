import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { limpiarRecuperacion } from '../../lib/recuperacion'
import CampoPassword from '../cuenta/CampoPassword'

// Pantalla que se muestra al entrar desde el enlace del correo de recuperación.
export default function NuevaPassword({ onTerminar }) {
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setAviso(null)

    if (nueva !== repetir) {
      setAviso('Las contraseñas no coinciden.')
      return
    }

    setEnviando(true)
    const { error } = await supabase.auth.updateUser({ password: nueva })
    setEnviando(false)

    if (error) {
      if (error.code === 'weak_password') {
        setAviso(
          'La contraseña es demasiado débil o ha aparecido en filtraciones de datos. Elige otra.'
        )
      } else if (error.code === 'same_password') {
        setAviso('La nueva contraseña debe ser distinta de la anterior.')
      } else {
        setAviso('No se ha podido actualizar la contraseña. Inténtalo de nuevo.')
      }
      return
    }

    limpiarRecuperacion()
    onTerminar()
  }

  // Cerrar sesión hace que App quite la marca y vuelva a la pantalla de inicio.
  async function cancelar() {
    await supabase.auth.signOut()
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Nueva contraseña</h1>

        <form onSubmit={enviar}>
          <CampoPassword
            id="recuperar-nueva"
            etiqueta="Nueva contraseña"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            autoComplete="new-password"
            minLength={12}
            required
          />
          <CampoPassword
            id="recuperar-repetir"
            etiqueta="Repite la nueva contraseña"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            autoComplete="new-password"
            minLength={12}
            required
          />

          {aviso && <p role="alert">{aviso}</p>}

          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Guardando...' : 'Guardar contraseña'}
          </button>
        </form>

        <div className="auth-acciones">
          <button
            type="button"
            className="boton boton-secundario"
            onClick={cancelar}
          >
            Cancelar
          </button>
        </div>
      </section>
    </main>
  )
}