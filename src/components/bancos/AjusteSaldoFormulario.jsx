import { useState } from 'react'
import './AjusteSaldoFormulario.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

// Fecha de hoy en la zona horaria local (no en UTC).
function obtenerFechaActual() {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}

// Convertir importes a céntimos para evitar errores de precisión.
function aCentimos(importe) {
  return Math.round(Number(importe) * 100)
}

export default function AjusteSaldoFormulario({
  banco,
  onGuardar,
  onCancelar
}) {
  const saldoActualCentimos = aCentimos(banco.saldo_actual)

  const [saldoReal, setSaldoReal] = useState(
    (saldoActualCentimos / 100).toFixed(2)
  )
  const [fecha, setFecha] = useState(obtenerFechaActual())
  const [motivo, setMotivo] = useState('')

  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  const saldoRealValido =
    saldoReal.trim() !== '' && Number.isFinite(Number(saldoReal))

  const diferenciaCentimos = saldoRealValido
    ? aCentimos(saldoReal) - saldoActualCentimos
    : 0

  const sinCambios = saldoRealValido && diferenciaCentimos === 0

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!saldoRealValido) {
      setError('Introduce un saldo real válido.')
      return
    }

    if (sinCambios) {
      setError('El saldo real coincide con el saldo actual.')
      return
    }

    if (!fecha) {
      setError('Selecciona la fecha del ajuste.')
      return
    }

    try {
      setGuardando(true)

      await onGuardar({
        saldo_real: Number(saldoReal),
        fecha,
        motivo: motivo.trim()
      })
    } catch (err) {
      setError(err.message || 'No se ha podido ajustar el saldo.')
      setGuardando(false)
    }
  }

  return (
    <form className="ajuste-saldo-formulario" onSubmit={handleSubmit}>
      <p className="ajuste-saldo-ayuda">
        Indica el saldo que tiene realmente la cuenta. Se creará un
        movimiento de ajuste por la diferencia.
      </p>

      <div className="ajuste-saldo-resumen">
        <div>
          <span>Saldo actual</span>
          <strong>
            {formatoImporte.format(saldoActualCentimos / 100)}
          </strong>
        </div>

        <div>
          <span>Diferencia</span>
          <strong
            className={
              diferenciaCentimos > 0
                ? 'ajuste-saldo-positivo'
                : diferenciaCentimos < 0
                  ? 'ajuste-saldo-negativo'
                  : ''
            }
          >
            {diferenciaCentimos > 0 ? '+' : ''}
            {formatoImporte.format(diferenciaCentimos / 100)}
          </strong>
        </div>
      </div>

      <div className="ajuste-saldo-campo">
        <label htmlFor="ajuste-saldo-real">Saldo real (€)</label>

        <input
          id="ajuste-saldo-real"
          type="number"
          step="0.01"
          value={saldoReal}
          onChange={(e) => setSaldoReal(e.target.value)}
          disabled={guardando}
          required
        />
      </div>

      <div className="ajuste-saldo-campo">
        <label htmlFor="ajuste-saldo-fecha">Fecha del ajuste</label>

        <input
          id="ajuste-saldo-fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          disabled={guardando}
          required
        />
      </div>

      <div className="ajuste-saldo-campo">
        <label htmlFor="ajuste-saldo-motivo">Motivo (opcional)</label>

        <input
          id="ajuste-saldo-motivo"
          type="text"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej. Comisión no registrada"
          maxLength={200}
          disabled={guardando}
        />
      </div>

      {sinCambios && (
        <p className="ajuste-saldo-aviso">
          El saldo real coincide con el saldo actual. No hace falta
          ajustar nada.
        </p>
      )}

      {error && (
        <p className="ajuste-saldo-error" role="alert">
          {error}
        </p>
      )}

      <div className="ajuste-saldo-acciones">
        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={guardando || !saldoRealValido || sinCambios}
        >
          {guardando ? 'Ajustando...' : 'Ajustar saldo'}
        </button>
      </div>
    </form>
  )
}