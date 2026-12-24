import { useState } from 'react'
import 'bootstrap-icons/font/bootstrap-icons.css'
import './CampoPassword.css'

// Campo de contraseña con icono para mostrarla u ocultarla.
export default function CampoPassword({ id, etiqueta, ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="campo-password">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-password-fila">
        <input id={id} type={visible ? 'text' : 'password'} {...props} />
        <button
          type="button"
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${etiqueta.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <i
            className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  )
}