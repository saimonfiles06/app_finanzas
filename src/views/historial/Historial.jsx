
import { useEffect, useState } from 'react'
import {
  listarRegistros,
  crearRegistro
} from '../../services/registrosService'
import RegistroFormulario from '../../components/historial/RegistroFormulario'
import './Historial.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

function formatearFecha(fecha) {
  if (!fecha) return '—'

  const [anio, mes, dia] = fecha.split('-')
  return `${dia}/${mes}/${anio}`
}

export default function Historial() {
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)

  // Cargar los registros existentes.
  useEffect(() => {
    let activa = true

    async function cargarRegistros() {
      try {
        setCargando(true)
        setError('')

        const datos = await listarRegistros()

        if (activa) {
          setRegistros(datos)
        }
      } catch (err) {
        if (activa) {
          setError(err.message || 'No se ha podido cargar el historial.')
        }
      } finally {
        if (activa) {
          setCargando(false)
        }
      }
    }

    cargarRegistros()

    return () => {
      activa = false
    }
  }, [])

  // Guardar un nuevo ingreso o gasto.
  async function handleGuardar(datos) {
    const nuevoRegistro = await crearRegistro(datos)

    setRegistros((actuales) => {
      const actualizados = [...actuales, nuevoRegistro]

      return actualizados.sort((a, b) => {
        const comparacionFecha = b.fecha.localeCompare(a.fecha)

        if (comparacionFecha !== 0) {
          return comparacionFecha
        }

        return b.fecha_creacion.localeCompare(a.fecha_creacion)
      })
    })

    setMostrarFormulario(false)
    setError('')
  }

  return (
    <section className="historial">
      <header className="historial-cabecera">
        <p>
          Consulta y gestiona tus ingresos y gastos registrados.
        </p>

        <button
          type="button"
          className="historial-boton-nuevo"
          onClick={() => setMostrarFormulario(true)}
        >
          + Nuevo registro
        </button>
      </header>

      {error && (
        <div className="historial-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p className="historial-estado">
          Cargando historial...
        </p>
      ) : registros.length === 0 ? (
        <div className="historial-vacio">
          <h2>No hay registros todavía</h2>
          <p>
            Cuando añadas ingresos o gastos, aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="historial-tabla-contenedor">
          <table className="historial-tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Categoría</th>
                <th>Banco</th>
                <th>Tipo</th>
                <th>Importe</th>
              </tr>
            </thead>

            <tbody>
              {registros.map((registro) => (
                <tr key={registro.id}>
                  <td>{formatearFecha(registro.fecha)}</td>

                  <td>
                    {registro.descripcion || 'Sin descripción'}
                  </td>

                  <td>
                    {registro.categoria?.nombre || '—'}
                  </td>

                  <td>
                    {registro.banco?.nombre || '—'}
                  </td>

                  <td>
                    <span
                      className={`historial-tipo historial-tipo-${registro.tipo}`}
                    >
                      {registro.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'}
                    </span>
                  </td>

                  <td
                    className={`historial-importe historial-importe-${registro.tipo}`}
                  >
                    {registro.tipo === 'gasto' ? '−' : '+'}
                    {formatoImporte.format(Number(registro.importe))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {mostrarFormulario && (
        <div
          className="historial-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setMostrarFormulario(false)
            }
          }}
        >
          <div
            className="historial-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="historial-modal-titulo"
          >
            <div className="historial-modal-cabecera">
              <h2 id="historial-modal-titulo">
                Nuevo registro
              </h2>

              <button
                type="button"
                className="historial-modal-cerrar"
                onClick={() => setMostrarFormulario(false)}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <RegistroFormulario
              onGuardar={handleGuardar}
              onCancelar={() => setMostrarFormulario(false)}
            />
          </div>
        </div>
      )}
    </section>
  )
}
