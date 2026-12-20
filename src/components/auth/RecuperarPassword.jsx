import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function RecuperarPassword({ onVolver }) {
  const [email, setEmail] = useState('')
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setAviso(null)
    setEnviando(true)

    // El enlace del correo devuelve al usuario a la aplicación.
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin
    })

    setEnviando(false)

    if (error) {
      setAviso({
        tipo: 'error',
        texto:
          error.code === 'over_email_send_rate_limit'
            ? 'Has pedido demasiados correos. Espera unos minutos e inténtalo de nuevo.'
            : 'No se ha podido enviar el correo. Inténtalo de nuevo.'
      })
      return
    }

    // Mensaje neutro: no se revela si el correo está registrado.
    setEnviado(true)
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Recuperar contraseña</h1>

        {enviado ? (
          <p role="status">
            Si el correo está registrado, recibirás un enlace para crear una
            nueva contraseña. Revisa también la carpeta de spam.
          </p>
        ) : (
          <form onSubmit={enviar}>
            <p>
              Escribe tu correo electrónico y te enviaremos un enlace para
              restablecer la contraseña.
            </p>

            <p>
              <label>
                Correo electrónico
                <br />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
            </p>

            {aviso && <p role="alert">{aviso.texto}</p>}

            <button type="submit" className="boton" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Enviar enlace'}
            </button>
          </form>
        )}

        <div className="auth-acciones">
          <button
            type="button"
            className="boton boton-secundario"
            onClick={onVolver}
          >
            Volver a iniciar sesión
          </button>
        </div>
      </section>
    </main>
  )
}