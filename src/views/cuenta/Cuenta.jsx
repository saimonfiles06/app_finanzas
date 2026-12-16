import CambiarPassword from '../../components/cuenta/CambiarPassword'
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
      </div>

      <section className="cuenta-tarjeta">
        <h2>Seguridad</h2>
        <CambiarPassword email={email} />
      </section>
    </div>
  )
}