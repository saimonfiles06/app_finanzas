import { useState } from 'react'
import { descargarCopiaSeguridad } from '../../services/copiaSeguridadService'
import './CopiaSeguridad.css'

export default function CopiaSeguridad() {
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState('')

  async function descargar() {
    setError('')
    setDescargando(true)

    try {
      await descargarCopiaSeguridad()
    } catch (e) {
      setError(e.message)
    }
    setDescargando(false)
  }

  return (
    <div className="copia-seguridad">
      <p>Descarga un fichero .csv con todos los datos que has registrado.</p>
      <button
        type="button"
        className="boton"
        onClick={descargar}
        disabled={descargando}
      >
        <i className="bi bi-download" aria-hidden="true" />{' '}
        {descargando ? 'Preparando...' : 'Descargar copia'}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}