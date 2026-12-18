
import { useEffect, useState } from 'react'

import {
  listarPresupuestos,
  crearPresupuesto,
  actualizarPresupuesto,
  eliminarPresupuesto
} from '../../services/presupuestosService'

import { listarCategorias } from '../../services/categoriasService'
import { listarRegistros } from '../../services/registrosService'

import PresupuestoFormulario from '../../components/presupuestos/PresupuestoFormulario'
import PresupuestoLista from '../../components/presupuestos/PresupuestoLista'

import './Presupuestos.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

// Convertir una fecha local a YYYY-MM-DD sin aplicar UTC.
function formatearFechaLocal(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

// Obtener los límites del periodo actual.
function obtenerPeriodoActual(periodo) {
  const ahora = new Date()
  const anio = ahora.getFullYear()

  let inicio
  let fin

  if (periodo === 'mensual') {
    const mes = ahora.getMonth()

    inicio = new Date(anio, mes, 1)
    fin = new Date(anio, mes + 1, 0)
  } else {
    inicio = new Date(anio, 0, 1)
    fin = new Date(anio, 11, 31)
  }

  return {
    inicio: formatearFechaLocal(inicio),
    fin: formatearFechaLocal(fin)
  }
}

// Calcular el gasto de un presupuesto en su periodo actual.
function calcularGastado(presupuesto, registros) {
  const { inicio, fin } = obtenerPeriodoActual(presupuesto.periodo)

  return registros.reduce((total, registro) => {
    const mismaCategoria =
      String(registro.categoria_id) === String(presupuesto.categoria_id)

    const esGasto = registro.tipo === 'gasto'
    const fechaValida =
      registro.fecha >= inicio && registro.fecha <= fin

    if (mismaCategoria && esGasto && fechaValida) {
      return total + Number(registro.importe)
    }

    return total
  }, 0)
}

export default function Presupuestos() {
  const [presupuestos, setPresupuestos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [registros, setRegistros] = useState([])

  const [cargando, setCargando] = useState(true)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [presupuestoEditar, setPresupuestoEditar] = useState(null)

  const [presupuestoEliminar, setPresupuestoEliminar] = useState(null)
  const [eliminando, setEliminando] = useState(false)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // Cargar los datos necesarios para los presupuestos.
  async function cargarDatos() {
    try {
      setCargando(true)
      setError('')

      const [
        datosPresupuestos,
        datosCategorias,
        datosRegistros
      ] = await Promise.all([
        listarPresupuestos(),
        listarCategorias(),
        listarRegistros()
      ])

      setPresupuestos(datosPresupuestos)
      setCategorias(datosCategorias)
      setRegistros(datosRegistros)
    } catch (err) {
      setError(err.message || 'No se han podido cargar los presupuestos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  // Añadir la categoría y el gasto calculado a cada presupuesto.
  const presupuestosCalculados = presupuestos.map(presupuesto => {
    const categoria = categorias.find(
      item => String(item.id) === String(presupuesto.categoria_id)
    )

    return {
      ...presupuesto,
      categoria: categoria || null,
      gastado: calcularGastado(presupuesto, registros)
    }
  })

  const totalLimites = presupuestosCalculados.reduce(
    (total, presupuesto) => total + Number(presupuesto.limite),
    0
  )

  const totalGastado = presupuestosCalculados.reduce(
    (total, presupuesto) => total + Number(presupuesto.gastado),
    0
  )

  // Abrir el formulario para crear un presupuesto.
  function abrirNuevoPresupuesto() {
    setPresupuestoEditar(null)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
  }

  // Abrir el formulario para editar un presupuesto.
  function abrirEditarPresupuesto(presupuesto) {
    setPresupuestoEditar(presupuesto)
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
    setPresupuestoEditar(null)
  }

  // Crear o actualizar un presupuesto.
  async function guardarPresupuesto(datos) {
    setError('')
    setMensaje('')

    if (presupuestoEditar) {
      await actualizarPresupuesto(presupuestoEditar.id, datos)
      setMensaje('Presupuesto actualizado correctamente.')
    } else {
      await crearPresupuesto(datos)
      setMensaje('Presupuesto creado correctamente.')
    }

    cerrarFormulario()
    await cargarDatos()
  }

  // Solicitar confirmación antes de eliminar.
  function solicitarEliminarPresupuesto(presupuesto) {
    setPresupuestoEliminar(presupuesto)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación.
  async function confirmarEliminarPresupuesto() {
    if (!presupuestoEliminar || eliminando) return

    try {
      setEliminando(true)
      setError('')

      await eliminarPresupuesto(presupuestoEliminar.id)

      setMensaje('Presupuesto eliminado correctamente.')
      setPresupuestoEliminar(null)

      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar el presupuesto.')
    } finally {
      setEliminando(false)
    }
  }

  return (
    <section className="presupuestos-vista">
      <div className="presupuestos-cabecera">
        <div>
          <p>
            Establece límites de gasto por categoría y controla cuánto
            has consumido durante el mes o el año.
          </p>
        </div>

        {!mostrarFormulario && (
          <button
            type="button"
            className="presupuestos-boton-nuevo"
            onClick={abrirNuevoPresupuesto}
          >
            + Nuevo presupuesto
          </button>
        )}
      </div>

      {mensaje && (
        <div className="presupuestos-mensaje-exito" role="status">
          {mensaje}
        </div>
      )}

      {error && !presupuestoEliminar && (
        <div className="presupuestos-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {!cargando &&
        !mostrarFormulario &&
        presupuestosCalculados.length > 0 && (
          <div className="presupuestos-resumen">
            <div className="presupuestos-resumen-icono">
              €
            </div>

            <div className="presupuestos-resumen-informacion">
              <span>Total gastado en categorías presupuestadas</span>
              <strong>{formatoImporte.format(totalGastado)}</strong>
            </div>

            <div className="presupuestos-resumen-limite">
              <span>Límites establecidos</span>
              <strong>{formatoImporte.format(totalLimites)}</strong>
            </div>

            <span className="presupuestos-resumen-cantidad">
              {presupuestosCalculados.length}{' '}
              {presupuestosCalculados.length === 1
                ? 'presupuesto'
                : 'presupuestos'}
            </span>
          </div>
        )}

      {mostrarFormulario ? (
        <div className="presupuestos-formulario-contenedor">
          <h3>
            {presupuestoEditar
              ? 'Editar presupuesto'
              : 'Nuevo presupuesto'}
          </h3>

          <PresupuestoFormulario
            presupuesto={presupuestoEditar}
            categorias={categorias}
            onGuardar={guardarPresupuesto}
            onCancelar={cerrarFormulario}
          />
        </div>
      ) : cargando ? (
        <p className="presupuestos-cargando">
          Cargando presupuestos...
        </p>
      ) : (
        <PresupuestoLista
          presupuestos={presupuestosCalculados}
          onEditar={abrirEditarPresupuesto}
          onEliminar={solicitarEliminarPresupuesto}
        />
      )}

      {/* Confirmación para eliminar un presupuesto */}
      {presupuestoEliminar && (
        <div
          className="presupuestos-modal-fondo"
          onMouseDown={e => {
            if (
              e.target === e.currentTarget &&
              !eliminando
            ) {
              setPresupuestoEliminar(null)
              setError('')
            }
          }}
        >
          <section
            className="presupuestos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="presupuestos-modal-titulo"
          >
            <h3 id="presupuestos-modal-titulo">
              Eliminar presupuesto
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar el presupuesto de{' '}
              <strong>
                {presupuestoEliminar.categoria?.nombre || 'esta categoría'}
              </strong>?
            </p>

            <p className="presupuestos-modal-aviso">
              Se eliminará el límite establecido, pero no se borrará
              ningún registro ni se modificará tu saldo bancario.
              Esta acción no se puede deshacer.
            </p>

            {error && (
              <div className="presupuestos-mensaje-error" role="alert">
                {error}
              </div>
            )}

            <div className="presupuestos-modal-acciones">
              <button
                type="button"
                className="presupuestos-modal-cancelar"
                onClick={() => {
                  setPresupuestoEliminar(null)
                  setError('')
                }}
                disabled={eliminando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="presupuestos-modal-confirmar"
                onClick={confirmarEliminarPresupuesto}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando...' : 'Eliminar presupuesto'}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
