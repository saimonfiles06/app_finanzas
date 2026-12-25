import CambiarPassword from '../../components/cuenta/CambiarPassword'
import CopiaSeguridad from '../../components/cuenta/CopiaSeguridad'
import SelectorTema from '../../components/cuenta/SelectorTema'
import './Cuenta.css'

export default function Cuenta({ email }) {
  return (
    <div className="cuenta">
      <div className="cuenta-columna">
        <section className="cuenta-tarjeta">
          <h2>Datos</h2>
          <p className="cuenta-etiqueta">Correo electrónico</p>
          <p className="cuenta-valor">{email}</p>
        </section>

        <section className="cuenta-tarjeta">
          <h2>Apariencia</h2>
          <SelectorTema />
        </section>

        <section className="cuenta-tarjeta cuenta-copia">
          <h2>Copia de seguridad</h2>
          <CopiaSeguridad />
        </section>
      </div>

      <section className="cuenta-tarjeta">
        <h2>Seguridad</h2>
        <CambiarPassword email={email} />
      </section>
    </div>
  )
}