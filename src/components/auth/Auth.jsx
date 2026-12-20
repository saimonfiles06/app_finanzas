import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Auth({ modo, onCambiarModo, onVolver }) {
  const esRegistro = modo === 'registro'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repetir, setRepetir] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setMensaje('')

    if (esRegistro && password !== repetir) {
      setMensaje('Las contraseñas no coinciden.')
      return
    }

    setEnviando(true)
    const credenciales = { email: email.trim(), password }
    const { data, error } = esRegistro
      ? await supabase.auth.signUp(credenciales)
      : await supabase.auth.signInWithPassword(credenciales)
    setEnviando(false)

    if (error) {
      if (esRegistro && error.code === 'weak_password') {
        setMensaje(
          'La contraseña es demasiado débil o ha aparecido en filtraciones de datos. Elige otra.'
        )
      } else {
        setMensaje(
          esRegistro
            ? 'No se ha podido completar el registro.'
            : 'Correo electrónico o contraseña incorrectos.'
        )
      }
    } else if (esRegistro && !data.session) {
      setMensaje('Revisa tu correo para confirmar la cuenta.')
    }
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>{esRegistro ? 'Crea tu cuenta' : 'Iniciar sesión'}</h1>

        <form onSubmit={enviar}>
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

          <p>
            <label>
              Contraseña
              <br />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={esRegistro ? 'new-password' : 'current-password'}
                minLength={esRegistro ? 8 : undefined}
                required
              />
            </label>
          </p>

          {esRegistro && (
            <p>
              <label>
                Repite la contraseña
                <br />
                <input
                  type="password"
                  value={repetir}
                  onChange={(e) => setRepetir(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </label>
            </p>
          )}

          {mensaje && <p role="alert">{mensaje}</p>}

          <button type="submit" className="boton" disabled={enviando}>
            {esRegistro ? 'Crear cuenta' : 'Entrar'}
          </button>
        </form>
        {!esRegistro && (
          <p>
            <button
              type="button"
              className="boton boton-secundario"
              onClick={() => onCambiarModo('recuperar')}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </p>
        )}
        <div className="auth-acciones">
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => onCambiarModo(esRegistro ? 'login' : 'registro')}
          >
            {esRegistro ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={onVolver}
          >
            Volver al inicio
          </button>
        </div>
      </section>
    </main>
  )
}