
import { useEffect, useState } from 'react'
import {
  listarRegistros,
  crearRegistro,
  actualizarRegistro,
  eliminarRegistro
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

function ordenarRegistros(registros) {
  return [...registros].sort((a, b) => {
    const comparacionFecha = b.fecha.localeCompare(a.fecha)

    if (comparacionFecha !== 0) {
      return comparacionFecha
    }

    return (b.fecha_creacion || '').localeCompare(
      a.fecha_creacion || ''
    )
  })
}

export default function Historial() {
  const [registros, setRegistros] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [registroEditando, setRegistroEditando] = useState(null)
  const [registroPendienteEliminar, setRegistroPendienteEliminar] = useState(null)
  const [registroEliminando, setRegistroEliminando] = useState(null)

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

  // Abrir el formulario para crear un registro.
  function abrirNuevoRegistro() {
    setRegistroEditando(null)
    setMostrarFormulario(true)
    setError('')
  }

  // Abrir el formulario para editar un registro.
  function abrirEdicion(registro) {
    setRegistroEditando(registro)
    setMostrarFormulario(true)
    setError('')
  }

  // Cerrar el formulario.
  function cerrarFormulario() {
    setMostrarFormulario(false)
    setRegistroEditando(null)
  }

  // Crear o actualizar un registro.
  async function handleGuardar(datos) {
    if (registroEditando) {
      const registroActualizado = await actualizarRegistro(
        registroEditando.id,
        datos
      )

      setRegistros((actuales) =>
        ordenarRegistros(
          actuales.map((registro) =>
            registro.id === registroActualizado.id
              ? registroActualizado
              : registro
          )
        )
      )
    } else {
      const nuevoRegistro = await crearRegistro(datos)

      setRegistros((actuales) =>
        ordenarRegistros([...actuales, nuevoRegistro])
      )
    }

    cerrarFormulario()
    setError('')
  }

  // Solicitar confirmación antes de eliminar.
  function solicitarEliminacion(registro) {
    setRegistroPendienteEliminar(registro)
    setError('')
  }

  // Cancelar la eliminación.
  function cancelarEliminacion() {
    if (registroEliminando !== null) return

    setRegistroPendienteEliminar(null)
  }

  // Eliminar el registro después de confirmar.
  async function handleEliminar() {
    if (!registroPendienteEliminar || registroEliminando !== null) {
      return
    }

    const registro = registroPendienteEliminar

    try {
      setError('')
      setRegistroEliminando(registro.id)

      await eliminarRegistro(registro.id)

      setRegistros((actuales) =>
        actuales.filter((item) => item.id !== registro.id)
      )

      setRegistroPendienteEliminar(null)
       } catch (err) {
      setError(err.message || 'No se ha podido eliminar el registro.')

      // Cerrar el aviso para que el error sea visible.
      setRegistroPendienteEliminar(null)
    } finally {
      setRegistroEliminando(null)
    }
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
          onClick={abrirNuevoRegistro}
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
                <th>Acciones</th>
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

                  <td className="historial-acciones">
                    <button
                      type="button"
                      className="historial-boton-editar"
                      onClick={() => abrirEdicion(registro)}
                      disabled={registroEliminando !== null}
                      aria-label={`Editar registro ${registro.id}`}
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="historial-boton-eliminar"
                      onClick={() => solicitarEliminacion(registro)}
                      disabled={registroEliminando !== null}
                      aria-label={`Eliminar registro ${registro.id}`}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal para crear o editar registros */}
      {mostrarFormulario && (
        <div
          className="historial-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              cerrarFormulario()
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
                {registroEditando ? 'Editar registro' : 'Nuevo registro'}
              </h2>

              <button
                type="button"
                className="historial-modal-cerrar"
                onClick={cerrarFormulario}
                aria-label="Cerrar formulario"
              >
                ×
              </button>
            </div>

            <RegistroFormulario
              registro={registroEditando}
              onGuardar={handleGuardar}
              onCancelar={cerrarFormulario}
            />
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {registroPendienteEliminar && (
        <div
          className="historial-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              cancelarEliminacion()
            }
          }}
        >
          <div
            className="historial-modal historial-modal-confirmacion"
            role="dialog"
            aria-modal="true"
            aria-labelledby="historial-confirmacion-titulo"
          >
            <div className="historial-modal-cabecera">
              <h2 id="historial-confirmacion-titulo">
                Eliminar registro
              </h2>

              <button
                type="button"
                className="historial-modal-cerrar"
                onClick={cancelarEliminacion}
                disabled={registroEliminando !== null}
                aria-label="Cerrar confirmación"
              >
                ×
              </button>
            </div>

            <p className="historial-confirmacion-texto">
              ¿Estás seguro de que quieres eliminar este registro?
            </p>

            <div className="historial-confirmacion-detalle">
              <strong>
                {registroPendienteEliminar.descripcion || 'Sin descripción'}
              </strong>

              <span>
                {registroPendienteEliminar.tipo === 'ingreso'
                  ? 'Ingreso'
                  : 'Gasto'}
                {' · '}
                {formatoImporte.format(
                  Number(registroPendienteEliminar.importe)
                )}
              </span>
            </div>

            <p className="historial-confirmacion-aviso">
              Esta acción no se puede deshacer.
            </p>

            <div className="historial-confirmacion-acciones">
              <button
                type="button"
                className="historial-boton-cancelar"
                disabled={registroEliminando !== null}
                onClick={cancelarEliminacion}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="historial-boton-eliminar"
                disabled={registroEliminando !== null}
                onClick={handleEliminar}
              >
                {registroEliminando !== null
                  ? 'Eliminando...'
                  : 'Eliminar registro'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
