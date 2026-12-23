import { useEffect } from 'react'
import { crearRegistro, actualizarRegistro } from '../../services/registrosService'
import RegistroFormulario from './RegistroFormulario'
import './RegistroModal.css'

// Ventana para crear o editar un registro desde cualquier pantalla.
// Sin la propiedad "registro" crea uno nuevo; con ella, lo edita.
export default function RegistroModal({ registro = null, onGuardado, onCerrar }) {
  // Cerrar con la tecla Escape.
  useEffect(() => {
    function alPulsarTecla(evento) {
      if (evento.key === 'Escape') onCerrar()
    }

    document.addEventListener('keydown', alPulsarTecla)
    return () => document.removeEventListener('keydown', alPulsarTecla)
  }, [onCerrar])

  async function guardar(datos) {
    if (registro) {
      await actualizarRegistro(registro.id, datos)
    } else {
      await crearRegistro(datos)
    }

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
          <h2 id="registro-modal-titulo">
            {registro ? 'Editar registro' : 'Nuevo registro'}
          </h2>

          <button
            type="button"
            className="registro-modal-cerrar"
            onClick={onCerrar}
            aria-label="Cerrar formulario"
          >
            ×
          </button>
        </div>

        <RegistroFormulario
          registro={registro}
          onGuardar={guardar}
          onCancelar={onCerrar}
        />
      </div>
    </div>
  )
}