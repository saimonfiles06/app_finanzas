
import { useEffect, useState } from 'react'

import {
  listarObjetivos,
  crearObjetivo,
  actualizarObjetivo,
  eliminarObjetivo
} from '../../services/objetivosService'

import {
  crearAportacion,
  listarAportaciones,
  actualizarAportacion,
  eliminarAportacion
} from '../../services/aportacionesObjetivosService'

import { listarBancos } from '../../services/bancosService'

import ObjetivoFormulario from '../../components/objetivos/ObjetivoFormulario'
import ObjetivoLista from '../../components/objetivos/ObjetivoLista'
import AportacionFormulario from '../../components/objetivos/AportacionFormulario'
import AportacionLista from '../../components/objetivos/AportacionLista'

import './Objetivos.css'

export default function Objetivos() {
  const [objetivos, setObjetivos] = useState([])
  const [bancos, setBancos] = useState([])
  const [aportaciones, setAportaciones] = useState([])
  const [cargando, setCargando] = useState(true)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [objetivoEditar, setObjetivoEditar] = useState(null)

  const [mostrarAportacion, setMostrarAportacion] = useState(false)
  const [aportacionEditar, setAportacionEditar] = useState(null)
  const [guardandoAportacion, setGuardandoAportacion] = useState(false)

  const [objetivoEliminar, setObjetivoEliminar] = useState(null)
  const [aportacionEliminar, setAportacionEliminar] = useState(null)

  const [eliminando, setEliminando] = useState(false)
  const [eliminandoAportacion, setEliminandoAportacion] = useState(false)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // Cargar objetivos, bancos y aportaciones.
  async function cargarDatos() {
    try {
      setCargando(true)
      setError('')

      const [
        datosObjetivos,
        datosBancos,
        datosAportaciones
      ] = await Promise.all([
        listarObjetivos(),
        listarBancos(),
        listarAportaciones()
      ])

      setObjetivos(datosObjetivos)
      setBancos(datosBancos)
      setAportaciones(datosAportaciones)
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

  // Abrir el formulario para crear un objetivo.
  function abrirNuevoObjetivo() {
    setObjetivoEditar(null)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
  }

  // Abrir el formulario para editar un objetivo.
  function abrirEditarObjetivo(objetivo) {
    setObjetivoEditar(objetivo)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Cerrar el formulario de objetivos.
  function cerrarFormulario() {
    setMostrarFormulario(false)
    setObjetivoEditar(null)
  }

  // Crear o actualizar un objetivo.
  async function guardarObjetivo(datos) {
    setError('')
    setMensaje('')

    if (objetivoEditar) {
      await actualizarObjetivo(objetivoEditar.id, datos)
      setMensaje('Objetivo actualizado correctamente.')
    } else {
      await crearObjetivo(datos)
      setMensaje('Objetivo creado correctamente.')
    }

    cerrarFormulario()
    await cargarDatos()
  }

  // Abrir el formulario para una nueva aportación.
  function abrirAportacion() {
    setAportacionEditar(null)
    setMensaje('')
    setError('')
    setMostrarAportacion(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Abrir el formulario para editar una aportación.
  function abrirEditarAportacion(aportacion) {
    setAportacionEditar(aportacion)
    setMensaje('')
    setError('')
    setMostrarAportacion(true)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }

  // Cerrar el formulario de aportaciones.
  function cerrarAportacion() {
    if (guardandoAportacion) return

    setMostrarAportacion(false)
    setAportacionEditar(null)
  }

  // Crear o actualizar una aportación.
  async function guardarAportacion(datos) {
    try {
      setGuardandoAportacion(true)
      setError('')
      setMensaje('')

      if (aportacionEditar) {
        await actualizarAportacion(aportacionEditar.id, datos)
        setMensaje('Aportación actualizada correctamente.')
      } else {
        await crearAportacion(datos)
        setMensaje('Aportación registrada correctamente.')
      }

      setMostrarAportacion(false)
      setAportacionEditar(null)

      // Supabase sincroniza los saldos mediante sus triggers.
      await cargarDatos()
    } finally {
      setGuardandoAportacion(false)
    }
  }

  // Solicitar confirmación antes de eliminar un objetivo.
  function solicitarEliminarObjetivo(objetivo) {
    setObjetivoEliminar(objetivo)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación de un objetivo.
  async function confirmarEliminarObjetivo() {
    if (!objetivoEliminar || eliminando) return

    try {
      setEliminando(true)
      setError('')

      await eliminarObjetivo(objetivoEliminar.id)

      setMensaje(
        `El objetivo ${objetivoEliminar.nombre} se ha eliminado correctamente.`
      )

      setObjetivos(actuales =>
        actuales.filter(
          objetivo => objetivo.id !== objetivoEliminar.id
        )
      )

      setObjetivoEliminar(null)
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar el objetivo.')
    } finally {
      setEliminando(false)
    }
  }

  // Solicitar confirmación antes de eliminar una aportación.
  function solicitarEliminarAportacion(aportacion) {
    setAportacionEliminar(aportacion)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación de una aportación.
  async function confirmarEliminarAportacion() {
    if (!aportacionEliminar || eliminandoAportacion) return

    try {
      setEliminandoAportacion(true)
      setError('')
      setMensaje('')

      await eliminarAportacion(aportacionEliminar.id)

      setMensaje('Aportación eliminada correctamente.')
      setAportacionEliminar(null)

      // El trigger devuelve el dinero al banco y actualiza el objetivo.
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar la aportación.')
    } finally {
      setEliminandoAportacion(false)
    }
  }

  return (
    <section className="objetivos-vista">
      <div className="objetivos-cabecera">
        <div>
          <p>
            Define tus metas de ahorro y consulta cuánto has conseguido
            acumular para cada una.
          </p>
        </div>

        {!mostrarFormulario && !mostrarAportacion && (
          <div className="objetivos-cabecera-acciones">
            <button
              type="button"
              className="objetivos-boton-aportar"
              onClick={abrirAportacion}
              disabled={objetivos.length === 0}
            >
              + Nueva aportación
            </button>

            <button
              type="button"
              className="objetivos-boton-nuevo"
              onClick={abrirNuevoObjetivo}
            >
              + Nuevo objetivo
            </button>
          </div>
        )}
      </div>

      {mensaje && (
        <div className="objetivos-mensaje-exito" role="status">
          {mensaje}
        </div>
      )}

      {error && !objetivoEliminar && !aportacionEliminar && (
        <div className="objetivos-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {mostrarFormulario ? (
        <div className="objetivos-formulario-contenedor">
          <h3>
            {objetivoEditar ? 'Editar objetivo' : 'Nuevo objetivo'}
          </h3>

          <ObjetivoFormulario
            objetivo={objetivoEditar}
            onGuardar={guardarObjetivo}
            onCancelar={cerrarFormulario}
          />
        </div>
      ) : mostrarAportacion ? (
        <div className="objetivos-formulario-contenedor">
          <h3>
            {aportacionEditar ? 'Editar aportación' : 'Nueva aportación'}
          </h3>

          <AportacionFormulario
            aportacion={aportacionEditar}
            objetivos={objetivos}
            bancos={bancos}
            onGuardar={guardarAportacion}
            onCancelar={cerrarAportacion}
          />
        </div>
      ) : (
        <>
          {cargando ? (
            <p className="objetivos-cargando">
              Cargando objetivos...
            </p>
          ) : (
            <>
              <ObjetivoLista
                objetivos={objetivos}
                onEditar={abrirEditarObjetivo}
                onEliminar={solicitarEliminarObjetivo}
                onAportar={abrirAportacion}
              />

              <AportacionLista
                aportaciones={aportaciones}
                objetivos={objetivos}
                bancos={bancos}
                onEditar={abrirEditarAportacion}
                onEliminar={solicitarEliminarAportacion}
              />
            </>
          )}
        </>
      )}

      {/* Confirmación para eliminar un objetivo */}
      {objetivoEliminar && (
        <div
          className="objetivos-modal-fondo"
          onMouseDown={e => {
            if (
              e.target === e.currentTarget &&
              !eliminando
            ) {
              setObjetivoEliminar(null)
              setError('')
            }
          }}
        >
          <section
            className="objetivos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="objetivos-modal-titulo"
          >
            <h3 id="objetivos-modal-titulo">
              Eliminar objetivo
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar el objetivo{' '}
              <strong>{objetivoEliminar.nombre}</strong>?
            </p>

            <p className="objetivos-modal-aviso">
              Si el objetivo tiene aportaciones registradas, no se podrá
              eliminar. Esta acción no se puede deshacer.
            </p>

            {error && (
              <div className="objetivos-mensaje-error" role="alert">
                {error}
              </div>
            )}

            <div className="objetivos-modal-acciones">
              <button
                type="button"
                className="objetivos-modal-cancelar"
                onClick={() => {
                  setObjetivoEliminar(null)
                  setError('')
                }}
                disabled={eliminando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="objetivos-modal-confirmar"
                onClick={confirmarEliminarObjetivo}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando...' : 'Eliminar objetivo'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Confirmación para eliminar una aportación */}
      {aportacionEliminar && (
        <div
          className="objetivos-modal-fondo"
          onMouseDown={e => {
            if (
              e.target === e.currentTarget &&
              !eliminandoAportacion
            ) {
              setAportacionEliminar(null)
              setError('')
            }
          }}
        >
          <section
            className="objetivos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aportacion-modal-titulo"
          >
            <h3 id="aportacion-modal-titulo">
              Eliminar aportación
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar esta aportación de{' '}
              <strong>
                {new Intl.NumberFormat('es-ES', {
                  style: 'currency',
                  currency: 'EUR'
                }).format(Number(aportacionEliminar.importe))}
              </strong>?
            </p>

            <p className="objetivos-modal-aviso">
              El importe se devolverá al saldo del banco de origen y se
              descontará del saldo acumulado del objetivo. Esta acción
              no se puede deshacer.
            </p>

            {error && (
              <div className="objetivos-mensaje-error" role="alert">
                {error}
              </div>
            )}

            <div className="objetivos-modal-acciones">
              <button
                type="button"
                className="objetivos-modal-cancelar"
                onClick={() => {
                  setAportacionEliminar(null)
                  setError('')
                }}
                disabled={eliminandoAportacion}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="objetivos-modal-confirmar"
                onClick={confirmarEliminarAportacion}
                disabled={eliminandoAportacion}
              >
                {eliminandoAportacion
                  ? 'Eliminando...'
                  : 'Eliminar aportación'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
