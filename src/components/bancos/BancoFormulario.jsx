
import { useEffect, useState } from 'react'
import './BancoFormulario.css'

export default function BancoFormulario({
  banco = null,
  onGuardar,
  onCancelar
}) {
  const [nombre, setNombre] = useState('')
  const [saldoInicial, setSaldoInicial] = useState('0')
  const [fechaInicial, setFechaInicial] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [permiteIngresos, setPermiteIngresos] = useState(true)
  const [permiteGastos, setPermiteGastos] = useState(true)

  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Cargar los datos cuando se edita un banco.
  useEffect(() => {
    if (banco) {
      setNombre(banco.nombre)
      setSaldoInicial(String(banco.saldo_inicial))
      setFechaInicial(banco.fecha_inicial)
      setPermiteIngresos(banco.permite_ingresos)
      setPermiteGastos(banco.permite_gastos)
    }
  }, [banco])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!nombre.trim()) {
      setError('El nombre del banco es obligatorio.')
      return
    }

    if (
      saldoInicial.trim() === '' ||
      !Number.isFinite(Number(saldoInicial)) ||
      Number(saldoInicial) < 0
    ) {
      setError('Introduce un saldo inicial válido.')
      return
    }

    if (!fechaInicial) {
      setError('Selecciona una fecha inicial.')
      return
    }

    if (!permiteIngresos && !permiteGastos) {
      setError('Debes seleccionar al menos un tipo de operación permitido.')
      return
    }

    const datos = {
      nombre: nombre.trim(),
      saldo_inicial: Number(saldoInicial),
      fecha_inicial: fechaInicial,
      permite_ingresos: permiteIngresos,
      permite_gastos: permiteGastos
    }

    try {
      setGuardando(true)
      await onGuardar(datos)
    } catch (err) {
      setError(err.message || 'No se ha podido guardar el banco.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="banco-formulario" onSubmit={handleSubmit}>
      <div className="campo-formulario">
        <label htmlFor="banco-nombre">Nombre del banco</label>
        <input
          id="banco-nombre"
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Banco Santander"
          maxLength={100}
          required
        />
      </div>

      <div className="campo-formulario">
        <label htmlFor="banco-saldo">Saldo inicial (€)</label>
        <input
          id="banco-saldo"
          type="number"
          value={saldoInicial}
          onChange={(e) => setSaldoInicial(e.target.value)}
          min="0"
          step="0.01"
          required
        />
      </div>

      <div className="campo-formulario">
        <label htmlFor="banco-fecha">Fecha del saldo inicial</label>
        <input
          id="banco-fecha"
          type="date"
          value={fechaInicial}
          onChange={(e) => setFechaInicial(e.target.value)}
          required
        />
      </div>

      <fieldset className="banco-permisos">
        <legend>Operaciones permitidas</legend>

        <label>
          <input
            type="checkbox"
            checked={permiteIngresos}
            onChange={(e) => setPermiteIngresos(e.target.checked)}
          />
          Permitir ingresos
        </label>

        <label>
          <input
            type="checkbox"
            checked={permiteGastos}
            onChange={(e) => setPermiteGastos(e.target.checked)}
          />
          Permitir gastos
        </label>
      </fieldset>

      {error && (
        <p className="banco-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="banco-formulario-acciones">
        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button type="submit" disabled={guardando}>
          {guardando
            ? 'Guardando...'
            : banco
              ? 'Guardar cambios'
              : 'Crear banco'}
        </button>
      </div>
    </form>
  )
}
