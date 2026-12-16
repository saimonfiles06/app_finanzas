import logo from '../../assets/logo_oscuro.png'

export default function WelcomeView({ onRegistro, onLogin }) {
  return (
    <main className="welcome">
      <h1>GESTIÓN FINANZAS PERSONALES</h1>
      <img src={logo} alt="Logo de Gestión Finanzas" className="welcome-logo" />
      <nav className="welcome-acciones">
        <button type="button" className="boton" onClick={onRegistro}>
          Crear Cuenta
        </button>
        <button type="button" className="boton" onClick={onLogin}>
          Iniciar sesión
        </button>
      </nav>
    </main>
  )
}