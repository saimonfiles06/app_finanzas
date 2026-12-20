
import { useEffect, useState } from 'react'

import {
  listarInversiones,
  crearInversion,
  actualizarInversion,
  eliminarInversion
} from '../../services/inversionesService'

import { listarBancos } from '../../services/bancosService'

import InversionFormulario from '../../components/inversiones/InversionFormulario'
import InversionLista from '../../components/inversiones/InversionLista'

import './Inversiones.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

export default function Inversiones() {
  const [inversiones, setInversiones] = useState([])
  const [bancos, setBancos] = useState([])
  const [cargando, setCargando] = useState(true)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [inversionEditar, setInversionEditar] = useState(null)

  const [inversionEliminar, setInversionEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // Cargar inversiones y bancos.
  async function cargarDatos() {
    try {
      setCargando(true)
      setError('')

      const [datosInversiones, datosBancos] = await Promise.all([
        listarInversiones(),
        listarBancos()
      ])

      setInversiones(datosInversiones)
      setBancos(datosBancos)
    } catch (err) {
      setError(err.message || 'No se han podido cargar los datos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    async function iniciarCarga() {
      await cargarDatos()
    }

    iniciarCarga()
  }, [])

  // Abrir el formulario para crear una inversión.
  function abrirNuevaInversion() {
    setInversionEditar(null)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
  }

  // Abrir el formulario para editar una inversión.
  function abrirEditarInversion(inversion) {
    setInversionEditar(inversion)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Cerrar el formulario.
  function cerrarFormulario() {
    setMostrarFormulario(false)
    setInversionEditar(null)
  }

  // Crear o actualizar una inversión.
  async function guardarInversion(datos) {
    setError('')
    setMensaje('')

    if (inversionEditar) {
      await actualizarInversion(inversionEditar.id, datos)
      setMensaje('Inversión actualizada correctamente.')
    } else {
      await crearInversion(datos)
      setMensaje('Inversión registrada correctamente.')
    }

    cerrarFormulario()

    // Supabase sincroniza el movimiento y el saldo mediante triggers.
    await cargarDatos()
  }

  // Solicitar confirmación antes de eliminar una inversión.
  function solicitarEliminarInversion(inversion) {
    setInversionEliminar(inversion)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación.
  async function confirmarEliminarInversion() {
    if (!inversionEliminar || eliminando) return

    try {
      setEliminando(true)
      setError('')

      await eliminarInversion(inversionEliminar.id)

      setMensaje('Inversión eliminada correctamente.')
      setInversionEliminar(null)

      // La clave foránea elimina el movimiento asociado automáticamente.
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar la inversión.')
    } finally {
      setEliminando(false)
    }
  }

  const totalInvertido = inversiones.reduce(
    (total, inversion) => total + Number(inversion.importe),
    0
  )

  return (
    <section className="inversiones-vista">
      <div className="inversiones-cabecera">
        <div>
          <p>
            Registra y consulta el dinero destinado a tus inversiones.
            Los importes se descuentan del saldo de su banco de origen,
            pero no se contabilizan como gastos.
          </p>
        </div>

        {!mostrarFormulario && (
          <button
            type="button"
            className="inversiones-boton-nuevo"
            onClick={abrirNuevaInversion}
          >
            + Nueva inversión
          </button>
        )}
      </div>

      {mensaje && (
        <div className="inversiones-mensaje-exito" role="status">
          {mensaje}
        </div>
      )}

      {error && !inversionEliminar && (
        <div className="inversiones-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {!cargando && !mostrarFormulario && inversiones.length > 0 && (
        <div className="inversiones-resumen">
          <div className="inversiones-resumen-icono">
            ↗
          </div>

          <div className="inversiones-resumen-informacion">
            <span>Total destinado a inversiones</span>
            <strong>{formatoImporte.format(totalInvertido)}</strong>
          </div>

          <span className="inversiones-resumen-cantidad">
            {inversiones.length}{' '}
            {inversiones.length === 1 ? 'inversión' : 'inversiones'}
          </span>
        </div>
      )}

      {mostrarFormulario ? (
        <div className="inversiones-formulario-contenedor">
          <h3>
            {inversionEditar ? 'Editar inversión' : 'Nueva inversión'}
          </h3>

          <InversionFormulario
            inversion={inversionEditar}
            bancos={bancos}
            onGuardar={guardarInversion}
            onCancelar={cerrarFormulario}
          />
        </div>
      ) : cargando ? (
        <p className="inversiones-cargando">
          Cargando inversiones...
        </p>
      ) : (
        <InversionLista
          inversiones={inversiones}
          bancos={bancos}
          onEditar={abrirEditarInversion}
          onEliminar={solicitarEliminarInversion}
        />
      )}

      {/* Confirmación para eliminar una inversión */}
      {inversionEliminar && (
        <div
          className="inversiones-modal-fondo"
          onMouseDown={e => {
            if (
              e.target === e.currentTarget &&
              !eliminando
            ) {
              setInversionEliminar(null)
              setError('')
            }
          }}
        >
          <section
            className="inversiones-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="inversiones-modal-titulo"
          >
            <h3 id="inversiones-modal-titulo">
              Eliminar inversión
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar esta inversión de{' '}
              <strong>
                {formatoImporte.format(Number(inversionEliminar.importe))}
              </strong>?
            </p>

            <p className="inversiones-modal-aviso">
              El movimiento bancario asociado también se eliminará
              automáticamente y el importe se devolverá al saldo
              del banco de origen. Esta acción no se puede deshacer.
            </p>

            {error && (
              <div className="inversiones-mensaje-error" role="alert">
                {error}
              </div>
            )}

            <div className="inversiones-modal-acciones">
              <button
                type="button"
                className="inversiones-modal-cancelar"
                onClick={() => {
                  setInversionEliminar(null)
                  setError('')
                }}
                disabled={eliminando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="inversiones-modal-confirmar"
                onClick={confirmarEliminarInversion}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando...' : 'Eliminar inversión'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
