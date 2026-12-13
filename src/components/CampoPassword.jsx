import { useState } from 'react'
import './CampoPassword.css'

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
          onClick={() => setVisible(!visible)}
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
    </div>
  )
}