
import { useState } from 'react'
import './ObjetivoFormulario.css'
// Valores del formulario según se cree o se edite un objetivo.
function valoresIniciales(objetivo) {
  if (!objetivo) {
    return {
      nombre: '',
      cantidadObjetivo: '',
      fechaObjetivo: '',
      configurado: true,
      esFondoEmergencia: false
    }
  }

  return {
    nombre: objetivo.nombre || '',
    cantidadObjetivo: objetivo.configurado
      ? String(objetivo.cantidad_objetivo)
      : '',
    fechaObjetivo: objetivo.fecha_objetivo || '',
    configurado: Boolean(objetivo.configurado),
    esFondoEmergencia: Boolean(objetivo.es_fondo_emergencia)
  }
}
export default function ObjetivoFormulario({
  objetivo = null,
  onGuardar,
  onCancelar
}) {
  const inicial = valoresIniciales(objetivo)

  const [nombre, setNombre] = useState(inicial.nombre)
  const [cantidadObjetivo, setCantidadObjetivo] = useState(inicial.cantidadObjetivo)
  const [fechaObjetivo, setFechaObjetivo] = useState(inicial.fechaObjetivo)
  const [configurado, setConfigurado] = useState(inicial.configurado)
  const [esFondoEmergencia, setEsFondoEmergencia] = useState(inicial.esFondoEmergencia)

  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [objetivoAnterior, setObjetivoAnterior] = useState(objetivo)

  const modoEdicion = Boolean(objetivo)

  // Si cambia el objetivo que se edita, se cargan sus datos.
  if (objetivo !== objetivoAnterior) {
    const valores = valoresIniciales(objetivo)

    setObjetivoAnterior(objetivo)
    setNombre(valores.nombre)
    setCantidadObjetivo(valores.cantidadObjetivo)
    setFechaObjetivo(valores.fechaObjetivo)
    setConfigurado(valores.configurado)
    setEsFondoEmergencia(valores.esFondoEmergencia)
    setError('')
  }

  function handleFondoEmergencia(checked) {
    setEsFondoEmergencia(checked)

    if (checked) {
      setNombre('Fondo de emergencia')
    } else if (nombre === 'Fondo de emergencia') {
      setNombre('')
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!nombre.trim()) {
      setError('Introduce el nombre del objetivo.')
      return
    }

    if (
      configurado &&
      (
        cantidadObjetivo === '' ||
        !Number.isFinite(Number(cantidadObjetivo)) ||
        Number(cantidadObjetivo) <= 0
      )
    ) {
      setError('Introduce una cantidad objetivo superior a cero.')
      return
    }

    try {
      setGuardando(true)

      await onGuardar({
        nombre: esFondoEmergencia
          ? 'Fondo de emergencia'
          : nombre.trim(),
        cantidad_objetivo: configurado
          ? Number(cantidadObjetivo)
          : 0,
        fecha_objetivo: fechaObjetivo || null,
        configurado,
        es_fondo_emergencia: esFondoEmergencia
      })

      if (!modoEdicion) {
        setNombre('')
        setCantidadObjetivo('')
        setFechaObjetivo('')
        setConfigurado(true)
        setEsFondoEmergencia(false)
      }
    } catch (err) {
      setError(err.message || 'No se ha podido guardar el objetivo.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="objetivo-formulario" onSubmit={handleSubmit}>
      <div className="objetivo-formulario-cabecera">
        <h2>
          {modoEdicion ? 'Editar objetivo' : 'Nuevo objetivo'}
        </h2>

        <p>
          Define una meta de ahorro y realiza un seguimiento de su progreso.
        </p>
      </div>

      <div className="objetivo-formulario-campos">
        <div className="objetivo-formulario-campo">
          <label htmlFor="objetivo-nombre">
            Nombre del objetivo
          </label>

          <input
            id="objetivo-nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Viaje, coche, estudios..."
            maxLength={100}
            required
            disabled={guardando || esFondoEmergencia}
          />
        </div>

        <label className="objetivo-formulario-opcion">
          <input
            type="checkbox"
            checked={esFondoEmergencia}
            onChange={(e) => handleFondoEmergencia(e.target.checked)}
            disabled={guardando || objetivo?.es_fondo_emergencia}
          />

          <span>
            <strong>Fondo de emergencia</strong>
            <small>
              Identificar este objetivo como fondo de emergencia.
            </small>
          </span>
        </label>

        <label className="objetivo-formulario-opcion">
          <input
            type="checkbox"
            checked={configurado}
            onChange={(e) => setConfigurado(e.target.checked)}
            disabled={guardando}
          />

          <span>
            <strong>Establecer una cantidad objetivo</strong>
            <small>
              Puedes crear el objetivo sin definir todavía una cantidad.
            </small>
          </span>
        </label>

        {configurado && (
          <div className="objetivo-formulario-campo">
            <label htmlFor="objetivo-cantidad">
              Cantidad objetivo (€)
            </label>

            <input
              id="objetivo-cantidad"
              type="number"
              min="0.01"
              step="0.01"
              value={cantidadObjetivo}
              onChange={(e) => setCantidadObjetivo(e.target.value)}
              placeholder="Ej. 5000"
              required
              disabled={guardando}
            />
          </div>
        )}

        <div className="objetivo-formulario-campo">
          <label htmlFor="objetivo-fecha">
            Fecha límite (opcional)
          </label>

          <input
            id="objetivo-fecha"
            type="date"
            value={fechaObjetivo}
            onChange={(e) => setFechaObjetivo(e.target.value)}
            disabled={guardando}
          />
        </div>
      </div>

      {error && (
        <p className="objetivo-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="objetivo-formulario-acciones">
        <button
          type="submit"
          className="boton objetivo-formulario-guardar"
          disabled={guardando}
        >
          {guardando
            ? 'Guardando...'
            : modoEdicion
              ? 'Guardar cambios'
              : 'Crear objetivo'}
        </button>

        {modoEdicion && (
          <button
            type="button"
            className="objetivo-formulario-cancelar"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
