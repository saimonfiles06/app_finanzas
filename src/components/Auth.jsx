import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Auth() {
  const [esRegistro, setEsRegistro] = useState(false)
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
      setMensaje(
        esRegistro
          ? 'No se ha podido completar el registro.'
          : 'Correo electrónico o contraseña incorrectos.'
      )
    } else if (esRegistro && !data.session) {
      setMensaje('Revisa tu correo para confirmar la cuenta.')
    }
  }

  function cambiarModo() {
    setEsRegistro(!esRegistro)
    setPassword('')
    setRepetir('')
    setMensaje('')
  }

  return (
    <main>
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

        <button type="submit" disabled={enviando}>
          {esRegistro ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>

      <p>
        <button type="button" onClick={cambiarModo}>
          {esRegistro ? 'Ya tengo cuenta' : 'Crear una cuenta'}
        </button>
      </p>
    </main>
  )
}