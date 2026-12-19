import { useEffect, useState } from 'react'

import {
  listarBancos,
  crearBanco,
  actualizarBanco,
  eliminarBanco,
  ajustarSaldoBanco
} from '../../services/bancosService'

import {
  listarTraspasos,
  crearTraspaso,
  actualizarTraspaso,
  eliminarTraspaso
} from '../../services/traspasosService'

import BancoFormulario from '../../components/bancos/BancoFormulario'
import BancoLista from '../../components/bancos/BancoLista'
import AjusteSaldoFormulario from '../../components/bancos/AjusteSaldoFormulario'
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

  const [traspasoEditar, setTraspasoEditar] = useState(null)
  const [traspasoEliminar, setTraspasoEliminar] = useState(null)
  const [eliminandoTraspaso, setEliminandoTraspaso] = useState(false)

  const [bancoEliminar, setBancoEliminar] = useState(null)
  const [bancoAjustar, setBancoAjustar] = useState(null)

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

  // Abrir el formulario de traspaso nuevo.
  function abrirFormularioTraspaso() {
    setMensaje('')
    setError('')
    setMostrarFormulario(false)
    setBancoEditar(null)
    setTraspasoEditar(null)
    setMostrarFormularioTraspaso(true)
  }

  // Abrir el formulario para editar un traspaso.
  function abrirEditarTraspaso(traspaso) {
    setMensaje('')
    setError('')
    setMostrarFormulario(false)
    setTraspasoEditar(traspaso)
    setMostrarFormularioTraspaso(true)
  }

  // Cerrar el formulario de traspaso.
  function cerrarFormularioTraspaso() {
    setMostrarFormularioTraspaso(false)
    setTraspasoEditar(null)
  }

  // Crear o actualizar un traspaso.
  async function guardarTraspaso(datos) {
    if (traspasoEditar) {
      await actualizarTraspaso(traspasoEditar.id, datos)
      setMensaje('Traspaso actualizado correctamente.')
    } else {
      await crearTraspaso(datos)
      setMensaje('Traspaso realizado correctamente.')
    }

    setError('')
    cerrarFormularioTraspaso()

    try {
      await cargarDatos()
    } catch (err) {
      setError(
        err.message ||
        'El traspaso se guardó, pero no se pudo actualizar la información.'
      )
    }
  }

  // Solicitar confirmación antes de eliminar un traspaso.
  function solicitarEliminarTraspaso(traspaso) {
    setTraspasoEliminar(traspaso)
    setMensaje('')
    setError('')
  }

  // Confirmar eliminación de un traspaso.
  async function confirmarEliminarTraspaso() {
    if (!traspasoEliminar || eliminandoTraspaso) return

    try {
      setEliminandoTraspaso(true)
      setError('')

      await eliminarTraspaso(traspasoEliminar.id)

      setMensaje('Traspaso eliminado correctamente.')
      setTraspasoEliminar(null)

      try {
        await cargarDatos()
      } catch (err) {
        setError(
          err.message ||
          'El traspaso se eliminó, pero no se pudo actualizar la información.'
        )
      }
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar el traspaso.')
    } finally {
      setEliminandoTraspaso(false)
    }
  }

  // Solicitar confirmación antes de eliminar un banco.
  function solicitarEliminarBanco(banco) {
    setMensaje('')
    setError('')

    // Solo se puede eliminar un banco con saldo 0.
    if (Math.round(Number(banco.saldo_actual) * 100) !== 0) {
      setError(
        `No puedes eliminar ${banco.nombre} porque su saldo no es 0 €. Traspasa el dinero a otro banco antes de eliminarlo.`
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setBancoEliminar(banco)
  }

  // Abrir el modal de ajuste de saldo.
  function abrirAjusteSaldo(banco) {
    setMensaje('')
    setError('')
    setBancoAjustar(banco)
  }

  // Cerrar el modal de ajuste de saldo.
  function cerrarAjusteSaldo() {
    setBancoAjustar(null)
  }

  // Guardar el ajuste de saldo.
  async function guardarAjuste({ saldo_real, fecha, motivo }) {
    await ajustarSaldoBanco(bancoAjustar.id, saldo_real, fecha, motivo)

    setMensaje(
      `El saldo de ${bancoAjustar.nombre} se ha ajustado correctamente.`
    )
    setBancoAjustar(null)

    try {
      await cargarDatos()
    } catch (err) {
      setError(
        err.message ||
        'El ajuste se guardó, pero no se pudo actualizar el listado.'
      )
    }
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
                onAjustar={abrirAjusteSaldo}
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
                <h3>
                  {traspasoEditar ? 'Editar traspaso' : 'Nuevo traspaso'}
                </h3>

                <TraspasoFormulario
                  bancos={bancos}
                  traspaso={traspasoEditar}
                  onGuardar={guardarTraspaso}
                  onCancelar={cerrarFormularioTraspaso}
                />
              </div>
            )}

            <TraspasoLista
              traspasos={traspasos}
              bancos={bancos}
              onEditar={abrirEditarTraspaso}
              onEliminar={solicitarEliminarTraspaso}
            />
          </section>
        </>
      )}

      {/* Modal de ajuste de saldo */}
      {bancoAjustar && (
        <div className="bancos-modal-fondo">
          <div
            className="bancos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ajuste-modal-titulo"
          >
            <h3 id="ajuste-modal-titulo">
              Ajustar saldo de {bancoAjustar.nombre}
            </h3>

            <AjusteSaldoFormulario
              banco={bancoAjustar}
              onGuardar={guardarAjuste}
              onCancelar={cerrarAjusteSaldo}
            />
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación de banco */}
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

      {/* Modal de confirmación de eliminación de traspaso */}
      {traspasoEliminar && (
        <div className="bancos-modal-fondo">
          <div
            className="bancos-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="traspaso-modal-titulo"
          >
            <h3 id="traspaso-modal-titulo">
              Eliminar traspaso
            </h3>

            <p>
              ¿Estás seguro de que quieres eliminar este traspaso?
            </p>

            <p className="bancos-modal-aviso">
              Se eliminarán los movimientos asociados y se revertirán
              automáticamente los importes en los saldos de ambos bancos.
              Esta operación no se puede deshacer.
            </p>

            <div className="bancos-modal-acciones">
              <button
                type="button"
                onClick={() => setTraspasoEliminar(null)}
                disabled={eliminandoTraspaso}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="bancos-modal-confirmar"
                onClick={confirmarEliminarTraspaso}
                disabled={eliminandoTraspaso}
              >
                {eliminandoTraspaso ? 'Eliminando...' : 'Eliminar traspaso'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}