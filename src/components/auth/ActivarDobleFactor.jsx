import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

// Activación obligatoria del 2FA: muestra el QR y pide un primer código.
export default function ActivarDobleFactor({ onListo }) {
  const [factor, setFactor] = useState(null)
  const [codigo, setCodigo] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const iniciado = useRef(false)

  useEffect(() => {
    // La marca evita crear dos factores si React ejecuta el efecto dos veces.
    if (iniciado.current) return
    iniciado.current = true

    async function iniciar() {
      // Limpia intentos anteriores que se quedaron sin verificar.
      const { data: existentes } = await supabase.auth.mfa.listFactors()
      const sinVerificar = (existentes?.all ?? []).filter(
        (f) => f.status === 'unverified'
      )
      for (const f of sinVerificar) {
        await supabase.auth.mfa.unenroll({ factorId: f.id })
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'App finanzas',
      })
      if (error) {
        setAviso('No se ha podido preparar el segundo factor. Recarga la página.')
        return
      }
      setFactor({
        id: data.id,
        qr: data.totp.qr_code,
        secreto: data.totp.secret,
      })
    }

    iniciar()
  }, [])

  async function enviar(e) {
    e.preventDefault()
    if (!factor) return
    setAviso('')
    setEnviando(true)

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

  async function cancelar() {
    await supabase.auth.signOut()
  }

  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Activa la verificación en dos pasos</h1>

        <p>
          Es obligatoria para usar la aplicación. Escanea el código QR con una
          app autenticadora (Google Authenticator, Microsoft Authenticator,
          Aegis, etc.) e introduce el código que te muestre.
        </p>

        {factor && (
          <>
            <p>
              <img
                src={factor.qr}
                alt="Código QR para la app autenticadora"
                width="200"
                height="200"
              />
            </p>
            <p>
              Si no puedes escanearlo, introduce esta clave a mano:
              <br />
              <code>{factor.secreto}</code>
            </p>
            <p>
              <strong>Guarda esta clave en un sitio seguro.</strong> Si pierdes
              el móvil, no hay códigos de recuperación y no podrás entrar.
            </p>
          </>
        )}

        <form onSubmit={enviar}>
          <p>
            <label>
              Código de 6 dígitos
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

          <button type="submit" className="boton" disabled={enviando || !factor}>
            {enviando ? 'Comprobando...' : 'Activar'}
          </button>
        </form>

        <div className="auth-acciones">
          <button
            type="button"
            className="boton boton-secundario"
            onClick={cancelar}
          >
            Cancelar y cerrar sesión
          </button>
        </div>
      </section>
    </main>
  )
}