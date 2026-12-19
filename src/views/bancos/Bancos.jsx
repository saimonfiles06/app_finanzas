
import { useEffect, useState } from 'react'

import {
  listarBancos,
  crearBanco,
  actualizarBanco,
  eliminarBanco
} from '../../services/bancosService'

import {
  listarTraspasos,
  crearTraspaso
} from '../../services/traspasosService'

import BancoFormulario from '../../components/bancos/BancoFormulario'
import BancoLista from '../../components/bancos/BancoLista'
import TraspasoFormulario from '../../components/traspasos/TraspasoFormulario'
import TraspasoLista from '../../components/traspasos/TraspasoLista'

import './Bancos.css'

export default function Bancos() {
  const [bancos, setBancos] = useState([])
  const [traspasos, setTraspasos] = useState([])
  const [cargando, setCargando] = useState(true)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [bancoEditar, setBancoEditar] = useState(null)

  const [mostrarFormularioTraspaso, setMostrarFormularioTraspaso] =
    useState(false)

  const [bancoEliminar, setBancoEliminar] = useState(null)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // Cargar bancos y traspasos.
  async function cargarDatos() {
    const [datosBancos, datosTraspasos] = await Promise.all([
      listarBancos(),
      listarTraspasos()
    ])

    setBancos(datosBancos)
    setTraspasos(datosTraspasos)
  }

  useEffect(() => {
    async function iniciarCarga() {
      try {
        setCargando(true)
        setError('')
        await cargarDatos()
      } catch (err) {
        setError(
          err.message || 'No se han podido cargar los datos bancarios.'
        )
      } finally {
        setCargando(false)
      }
    }

    iniciarCarga()
  }, [])

  // Abrir el formulario para crear un banco.
  function abrirNuevoBanco() {
    setBancoEditar(null)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
    setMostrarFormularioTraspaso(false)
  }

  // Abrir el formulario para editar un banco.
  function abrirEditarBanco(banco) {
    setBancoEditar(banco)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
    setMostrarFormularioTraspaso(false)
  }

  // Cerrar el formulario de banco.
  function cerrarFormulario() {
    setMostrarFormulario(false)
    setBancoEditar(null)
  }

  // Crear o actualizar un banco.
  async function guardarBanco(datos) {
    if (bancoEditar) {
      await actualizarBanco(bancoEditar.id, datos)
      setMensaje('Banco actualizado correctamente.')
    } else {
      await crearBanco(datos)
      setMensaje('Banco creado correctamente.')
    }

    cerrarFormulario()

    try {
      await cargarDatos()
    } catch (err) {
      setError(
        err.message || 'El banco se guardó, pero no se pudo actualizar el listado.'
      )
    }
  }

  // Abrir el formulario de traspaso.
  function abrirFormularioTraspaso() {
    setMensaje('')
    setError('')
    setMostrarFormulario(false)
    setBancoEditar(null)
    setMostrarFormularioTraspaso(true)
  }

  // Cerrar el formulario de traspaso.
  function cerrarFormularioTraspaso() {
    setMostrarFormularioTraspaso(false)
  }

  // Crear un traspaso mediante la función RPC.
  async function guardarTraspaso(datos) {
    await crearTraspaso(datos)

    setMostrarFormularioTraspaso(false)
    setMensaje('Traspaso realizado correctamente.')
    setError('')

    try {
      await cargarDatos()
    } catch (err) {
      setError(
        err.message ||
        'El traspaso se realizó, pero no se pudo actualizar la información.'
      )
    }
  }

  // Solicitar confirmación antes de eliminar un banco.
  function solicitarEliminarBanco(banco) {
    setBancoEliminar(banco)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación lógica.
  async function confirmarEliminarBanco() {
    if (!bancoEliminar) return

    try {
      setError('')

      await eliminarBanco(bancoEliminar.id)

      setMensaje(
        `El banco ${bancoEliminar.nombre} se ha eliminado correctamente.`
      )

      setBancoEliminar(null)
      await cargarDatos()
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar el banco.')
      setBancoEliminar(null)
    }
  }

  return (
    <section className="bancos-vista">
      <div className="bancos-cabecera">
        <div>
          <p>
            Gestiona tus bancos, consulta sus saldos y realiza traspasos
            entre tus cuentas.
          </p>
        </div>

        {!mostrarFormulario && !mostrarFormularioTraspaso && (
          <button
            type="button"
            className="bancos-boton-nuevo"
            onClick={abrirNuevoBanco}
          >
            + Nuevo banco
          </button>
        )}
      </div>

      {mensaje && (
        <div className="bancos-mensaje-exito" role="status">
          {mensaje}
        </div>
      )}

      {error && (
        <div className="bancos-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p className="bancos-cargando">
          Cargando información bancaria...
        </p>
      ) : (
        <>
          {/* Apartado de bancos */}
          <section className="bancos-apartado">

            {mostrarFormulario ? (
              <div className="bancos-formulario-contenedor">
                <h3>
                  {bancoEditar ? 'Editar banco' : 'Nuevo banco'}
                </h3>

                <BancoFormulario
                  banco={bancoEditar}
                  onGuardar={guardarBanco}
                  onCancelar={cerrarFormulario}
                />
              </div>
            ) : (
              <BancoLista
                bancos={bancos}
                onEditar={abrirEditarBanco}
                onEliminar={solicitarEliminarBanco}
              />
            )}
          </section>

          {/* Apartado de traspasos */}
          <section className="bancos-apartado">
            <div className="bancos-apartado-cabecera">
              <div>
                <h3>Traspasos entre bancos</h3>
                <p>
                  Transfiere dinero entre tus cuentas y consulta
                  las operaciones realizadas.
                </p>
              </div>

              {!mostrarFormularioTraspaso && (
                <button
                  type="button"
                  className="bancos-boton-traspaso"
                  onClick={abrirFormularioTraspaso}
                  disabled={bancos.length < 2}
                >
                  + Nuevo traspaso
                </button>
              )}
            </div>

            {mostrarFormularioTraspaso && (
              <div className="bancos-formulario-contenedor">
                <h3>Nuevo traspaso</h3>

                <TraspasoFormulario
                  bancos={bancos}
                  onGuardar={guardarTraspaso}
                  onCancelar={cerrarFormularioTraspaso}
                />
              </div>
            )}

            <TraspasoLista
              traspasos={traspasos}
              bancos={bancos}
            />
          </section>
        </>
      )}

      {/* Modal de confirmación de eliminación */}
      {bancoEliminar && (
        <div className="bancos-modal-fondo">
          <div
            className="bancos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bancos-modal-titulo"
          >
            <h3 id="bancos-modal-titulo">
              Eliminar banco
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar el banco{' '}
              <strong>{bancoEliminar.nombre}</strong>?
            </p>

            <p className="bancos-modal-aviso">
              El banco dejará de aparecer en el listado, pero sus
              registros relacionados se conservarán.
            </p>

            <div className="bancos-modal-acciones">
              <button
                type="button"
                onClick={() => setBancoEliminar(null)}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="bancos-modal-confirmar"
                onClick={confirmarEliminarBanco}
              >
                Eliminar banco
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
