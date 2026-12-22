import { useEffect } from 'react'
import { crearRegistro } from '../../services/registrosService'
import RegistroFormulario from './RegistroFormulario'
import './RegistroModal.css'

// Ventana para crear un registro desde cualquier pantalla.
export default function RegistroModal({ onGuardado, onCerrar }) {
  // Cerrar con la tecla Escape.
  useEffect(() => {
    function alPulsarTecla(evento) {
      if (evento.key === 'Escape') onCerrar()
    }

    document.addEventListener('keydown', alPulsarTecla)
    return () => document.removeEventListener('keydown', alPulsarTecla)
  }, [onCerrar])

  async function guardar(datos) {
    await crearRegistro(datos)
    onGuardado()
  }

  return (
    <div
      className="registro-modal-fondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCerrar()
      }}
    >
      <div
        className="registro-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="registro-modal-titulo"
      >
        <div className="registro-modal-cabecera">
          <h2 id="registro-modal-titulo">Nuevo registro</h2>

          <button
            type="button"
            className="registro-modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar formulario"
          >
            ×
          </button>
        </div>

        <RegistroFormulario onGuardar={guardar} onCancelar={onCerrar} />
      </div>
    </div>
  )
}