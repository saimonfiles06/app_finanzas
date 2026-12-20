import { Component } from 'react'
import './ErrorBoundary.css'

// Evita que un fallo al dibujar una pantalla deje toda la página en blanco.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hayError: false }
  }

  static getDerivedStateFromError() {
    return { hayError: true }
  }

  componentDidCatch(error, info) {
    console.error('Error en la interfaz:', error, info?.componentStack)
  }

  render() {
    if (!this.state.hayError) return this.props.children

    return (
      <div className="error-boundary" role="alert">
        <h2>Algo ha salido mal</h2>
        <p>
          Ha ocurrido un error inesperado al mostrar esta pantalla. Tus datos
          no se han perdido.
        </p>
        <button
          type="button"
          className="boton"
          onClick={() => window.location.reload()}
        >
          Recargar la página
        </button>
      </div>
    )
  }
}