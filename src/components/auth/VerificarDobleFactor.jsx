import { useState } from 'react'
import { supabase } from '../../lib/supabase'

// Segundo paso del login: pide el código de 6 dígitos de la app autenticadora.
export default function VerificarDobleFactor({ onListo }) {
  const [codigo, setCodigo] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setAviso('')
    setEnviando(true)

    const { data: factores, error: errorFactores } =
      await supabase.auth.mfa.listFactors()
    const factor = factores?.totp?.[0]

    if (errorFactores || !factor) {
      setEnviando(false)
      setAviso('No se ha podido comprobar el segundo factor. Inténtalo de nuevo.')
      return
    }

    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code: codigo.trim(),
    })
    setEnviando(false)

    if (error) {
      setCodigo('')
      setAviso('Código incorrecto o caducado. Inténtalo de nuevo.')
      return
    }

    onListo()
  }

  // Cerrar sesión hace que App vuelva a la pantalla de inicio.
  async function cancelar() {
    await supabase.auth.signOut()
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Verificación en dos pasos</h1>

        <form onSubmit={enviar}>
          <p>Introduce el código de 6 dígitos de tu app autenticadora.</p>

          <p>
            <label>
              Código
              <br />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                required
              />
            </label>
          </p>

          {aviso && <p role="alert">{aviso}</p>}

          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Comprobando...' : 'Verificar'}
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