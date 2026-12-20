import { useMemo, useState } from 'react'
import './AportacionFormulario.css'

function obtenerFechaActual() {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

export default function AportacionFormulario({
  aportacion = null,
  objetivos = [],
  bancos = [],
  onGuardar,
  onCancelar
}) {
  const [objetivoId, setObjetivoId] = useState(
    aportacion ? String(aportacion.objetivo_id) : ''
  )
  const [bancoId, setBancoId] = useState(
    aportacion ? String(aportacion.banco_id) : ''
  )
  const [importe, setImporte] = useState(
    aportacion ? String(aportacion.importe) : ''
  )
  const [fecha, setFecha] = useState(
    aportacion ? aportacion.fecha : obtenerFechaActual()
  )
  const [descripcion, setDescripcion] = useState(
    aportacion ? aportacion.descripcion || '' : ''
  )

  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [aportacionAnterior, setAportacionAnterior] = useState(aportacion)

  const modoEdicion = Boolean(aportacion)

  const bancosPermitidos = useMemo(
    () => bancos.filter(
      banco => banco.permite_gastos && !banco.eliminado
    ),
    [bancos]
  )

  // Si cambia la aportación que se edita, se cargan sus datos.
  if (aportacion !== aportacionAnterior) {
    setAportacionAnterior(aportacion)
    setObjetivoId(aportacion ? String(aportacion.objetivo_id) : '')
    setBancoId(aportacion ? String(aportacion.banco_id) : '')
    setImporte(aportacion ? String(aportacion.importe) : '')
    setFecha(aportacion ? aportacion.fecha : obtenerFechaActual())
    setDescripcion(aportacion ? aportacion.descripcion || '' : '')
    setError('')
  }

  const bancoSeleccionado = bancosPermitidos.find(
    banco => String(banco.id) === bancoId
  )

  const saldoDisponible = bancoSeleccionado
    ? Number(bancoSeleccionado.saldo_actual || 0) +
      (
        aportacion &&
        String(aportacion.banco_id) === bancoId
          ? Number(aportacion.importe)
          : 0
      )
    : 0

  const importeValido =
    importe !== '' &&
    Number.isFinite(Number(importe)) &&
    Number(importe) > 0

  const saldoInsuficiente =
    Boolean(bancoSeleccionado) &&
    importeValido &&
    Number(importe) > saldoDisponible

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!objetivoId) {
      setError('Selecciona un objetivo.')
      return
    }

    if (!bancoId) {
      setError('Selecciona un banco de origen.')
      return
    }

    if (!importeValido) {
      setError('Introduce un importe válido mayor que cero.')
      return
    }

    if (saldoInsuficiente) {
      setError('El importe supera el saldo disponible del banco.')
      return
    }

    if (!fecha) {
      setError('Selecciona la fecha de la aportación.')
      return
    }

    try {
      setGuardando(true)

      await onGuardar({
        objetivo_id: Number(objetivoId),
        banco_id: Number(bancoId),
        importe: Number(importe),
        fecha,
        descripcion: descripcion.trim() || null
      })
    } catch (err) {
      setError(err.message || 'No se ha podido guardar la aportación.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="aportacion-formulario" onSubmit={handleSubmit}>
      <div className="aportacion-formulario-campo">
        <label htmlFor="aportacion-objetivo">
          Objetivo
        </label>

        <select
          id="aportacion-objetivo"
          value={objetivoId}
          onChange={e => setObjetivoId(e.target.value)}
          disabled={guardando}
          required
        >
          <option value="">Selecciona un objetivo</option>

          {objetivos.map(objetivo => (
            <option key={objetivo.id} value={objetivo.id}>
              {objetivo.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="aportacion-formulario-campo">
        <label htmlFor="aportacion-banco">
          Banco de origen
        </label>

        <select
          id="aportacion-banco"
          value={bancoId}
          onChange={e => setBancoId(e.target.value)}
          disabled={guardando}
          required
        >
          <option value="">Selecciona un banco</option>

          {bancosPermitidos.map(banco => (
            <option key={banco.id} value={banco.id}>
              {banco.nombre}
            </option>
          ))}
        </select>

        {bancosPermitidos.length === 0 && (
          <small className="aportacion-formulario-ayuda">
            No tienes bancos activos que permitan realizar gastos.
          </small>
        )}

        {bancoSeleccionado && (
          <div className="aportacion-saldo-disponible">
            <span>Saldo disponible</span>
            <strong>
              {formatoImporte.format(saldoDisponible)}
            </strong>
          </div>
        )}
      </div>

      <div className="aportacion-formulario-campo">
        <label htmlFor="aportacion-importe">
          Importe de la aportación (€)
        </label>

        <input
          id="aportacion-importe"
          type="number"
          min="0.01"
          step="0.01"
          value={importe}
          onChange={e => setImporte(e.target.value)}
          placeholder="Ej. 100"
          disabled={guardando}
          required
        />

        {saldoInsuficiente && (
          <small className="aportacion-formulario-aviso">
            El importe supera el saldo disponible.
          </small>
        )}
      </div>

      <div className="aportacion-formulario-campo">
        <label htmlFor="aportacion-fecha">
          Fecha
        </label>

        <input
          id="aportacion-fecha"
          type="date"
          value={fecha}
          onChange={e => setFecha(e.target.value)}
          disabled={guardando}
          required
        />
      </div>

      <div className="aportacion-formulario-campo">
        <label htmlFor="aportacion-descripcion">
          Descripción (opcional)
        </label>

        <textarea
          id="aportacion-descripcion"
          value={descripcion}
          onChange={e => setDescripcion(e.target.value)}
          placeholder="Ej. Aportación mensual"
          rows="3"
          maxLength="250"
          disabled={guardando}
        />
      </div>

      {error && (
        <p className="aportacion-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="aportacion-formulario-acciones">
        <button
          type="button"
          className="aportacion-formulario-cancelar"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="aportacion-formulario-guardar"
          disabled={
            guardando ||
            bancosPermitidos.length === 0 ||
            saldoInsuficiente
          }
        >
          {guardando
            ? 'Guardando...'
            : modoEdicion
              ? 'Guardar cambios'
              : 'Registrar aportación'}
        </button>
      </div>
    </form>
  )
}
