import { useState } from 'react'
import './CategoriaFormulario.css'

export default function CategoriaFormulario({
  categoria = null,
  onGuardar,
  onCancelar
}) {
  const [nombre, setNombre] = useState(categoria ? categoria.nombre : '')
  const [tipo, setTipo] = useState(categoria ? categoria.tipo : 'gasto')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [categoriaAnterior, setCategoriaAnterior] = useState(categoria)

  const modoEdicion = Boolean(categoria)

  // Si cambia la categoría que se edita, se cargan sus datos.
  if (categoria !== categoriaAnterior) {
    setCategoriaAnterior(categoria)
    setNombre(categoria ? categoria.nombre : '')
    setTipo(categoria ? categoria.tipo : 'gasto')
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!nombre.trim()) {
      setError('Introduce el nombre de la categoría.')
      return
    }

    try {
      setGuardando(true)

      await onGuardar({
        nombre: nombre.trim(),
        tipo
      })

      if (!modoEdicion) {
        setNombre('')
        setTipo('gasto')
      }
    } catch (err) {
      setError(err.message || 'No se ha podido guardar la categoría.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="categoria-formulario" onSubmit={handleSubmit}>
      <div className="categoria-formulario-cabecera">
        <h2>
          {modoEdicion ? 'Editar categoría' : 'Nueva categoría'}
        </h2>
      </div>

      <div className="categoria-formulario-campos">
        <div className="categoria-formulario-campo">
          <label htmlFor="categoria-nombre">
            Nombre
          </label>

          <input
            id="categoria-nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Alimentación"
            maxLength={100}
            required
            disabled={guardando}
          />
        </div>

        {!modoEdicion && (
          <div className="categoria-formulario-campo">
            <label htmlFor="categoria-tipo">
              Tipo
            </label>

            <select
              id="categoria-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              disabled={guardando}
            >
              <option value="gasto">Gasto</option>
              <option value="ingreso">Ingreso</option>
            </select>
          </div>
        )}
      </div>

      {error && (
        <p className="categoria-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="categoria-formulario-acciones">
        <button
          type="submit"
          className="boton categoria-formulario-guardar"
          disabled={guardando}
        >
          {guardando
            ? 'Guardando...'
            : modoEdicion
              ? 'Guardar cambios'
              : 'Crear categoría'}
        </button>

        {modoEdicion && (
          <button
            type="button"
            className="categoria-formulario-cancelar"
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
