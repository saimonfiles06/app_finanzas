
import { useEffect, useState } from 'react'

import {
  listarBancos,
  crearBanco,
  actualizarBanco,
  eliminarBanco
} from '../../services/bancosService'

import BancoFormulario from '../../components/bancos/BancoFormulario'
import BancoLista from '../../components/bancos/BancoLista'

import './Bancos.css'

export default function Bancos() {
  const [bancos, setBancos] = useState([])
  const [cargando, setCargando] = useState(true)

  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [bancoEditar, setBancoEditar] = useState(null)

  const [bancoEliminar, setBancoEliminar] = useState(null)

  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')

  // Cargar los bancos del usuario.
  async function cargarBancos() {
    try {
      setCargando(true)
      setError('')

      const datos = await listarBancos()
      setBancos(datos)
    } catch (err) {
      setError(err.message || 'No se han podido cargar los bancos.')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarBancos()
  }, [])

  // Abrir el formulario para crear un banco.
  function abrirNuevoBanco() {
    setBancoEditar(null)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
  }

  // Abrir el formulario para editar un banco.
  function abrirEditarBanco(banco) {
    setBancoEditar(banco)
    setMensaje('')
    setError('')
    setMostrarFormulario(true)
  }

  // Cerrar el formulario.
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
    await cargarBancos()
  }

  // Solicitar confirmación antes de eliminar.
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
      await cargarBancos()
    } catch (err) {
      setError(err.message || 'No se ha podido eliminar el banco.')
      setBancoEliminar(null)
    }
  }

  return (
    <section className="bancos-vista">
      <div className="bancos-cabecera">
        <div>
          {/* <h2>Bancos</h2> */}
          <p>
            Gestiona tus bancos y configura sus operaciones permitidas.
          </p>
        </div>

        {!mostrarFormulario && (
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
        <>
          {cargando ? (
            <p className="bancos-cargando">
              Cargando bancos...
            </p>
          ) : (
            <BancoLista
              bancos={bancos}
              onEditar={abrirEditarBanco}
              onEliminar={solicitarEliminarBanco}
            />
          )}
        </>
      )}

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
              ¿Estás seguro de que quieres eliminar el banco
              {' '}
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
