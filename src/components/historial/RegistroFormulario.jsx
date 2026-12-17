
import { useEffect, useMemo, useState } from 'react'
import { listarBancos } from '../../services/bancosService'
import { listarCategorias } from '../../services/categoriasService'
import './RegistroFormulario.css'

export default function RegistroFormulario({
  registro = null,
  onGuardar,
  onCancelar
}) {
  const modoEdicion = Boolean(registro)

  const [tipo, setTipo] = useState('gasto')
  const [bancoId, setBancoId] = useState('')
  const [categoriaId, setCategoriaId] = useState('')
  const [importe, setImporte] = useState('')
  const [fecha, setFecha] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [descripcion, setDescripcion] = useState('')

  const [bancos, setBancos] = useState([])
  const [categorias, setCategorias] = useState([])

  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  // Cargar bancos y categorías.
  useEffect(() => {
    let activa = true

    async function cargarDatos() {
      try {
        setCargando(true)
        setError('')

        const [datosBancos, datosCategorias] = await Promise.all([
          listarBancos(),
          listarCategorias()
        ])

        if (activa) {
          setBancos(datosBancos)
          setCategorias(datosCategorias)
        }
      } catch (err) {
        if (activa) {
          setError(err.message || 'No se han podido cargar los datos.')
        }
      } finally {
        if (activa) {
          setCargando(false)
        }
      }
    }

    cargarDatos()

    return () => {
      activa = false
    }
  }, [])

  // Cargar los datos del registro cuando se edita.
  useEffect(() => {
    if (registro) {
      setTipo(registro.tipo)
      setBancoId(String(registro.banco_id))
      setCategoriaId(String(registro.categoria_id))
      setImporte(String(registro.importe))
      setFecha(registro.fecha)
      setDescripcion(registro.descripcion || '')
    } else {
      setTipo('gasto')
      setBancoId('')
      setCategoriaId('')
      setImporte('')
      setFecha(new Date().toISOString().split('T')[0])
      setDescripcion('')
    }

    setError('')
  }, [registro])

  // Filtrar categorías según el tipo seleccionado.
  const categoriasFiltradas = useMemo(() => {
    return categorias.filter((categoria) => categoria.tipo === tipo)
  }, [categorias, tipo])

  // Filtrar bancos según las operaciones permitidas.
  const bancosFiltrados = useMemo(() => {
    return bancos.filter((banco) =>
      tipo === 'ingreso'
        ? banco.permite_ingresos
        : banco.permite_gastos
    )
  }, [bancos, tipo])

  function handleCambiarTipo(nuevoTipo) {
    setTipo(nuevoTipo)
    setBancoId('')
    setCategoriaId('')
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!bancoId) {
      setError('Selecciona un banco.')
      return
    }

    if (!categoriaId) {
      setError('Selecciona una categoría.')
      return
    }

    if (
      importe.trim() === '' ||
      !Number.isFinite(Number(importe)) ||
      Number(importe) <= 0
    ) {
      setError('Introduce un importe mayor que cero.')
      return
    }

    if (!fecha) {
      setError('Selecciona una fecha.')
      return
    }

    try {
      setGuardando(true)

      await onGuardar({
        banco_id: Number(bancoId),
        categoria_id: Number(categoriaId),
        tipo,
        importe: Number(importe),
        fecha,
        descripcion: descripcion.trim()
      })
    } catch (err) {
      setError(err.message || 'No se ha podido guardar el registro.')
    } finally {
      setGuardando(false)
    }
  }

  if (cargando) {
    return (
      <p className="registro-formulario-estado">
        Cargando bancos y categorías...
      </p>
    )
  }

  return (
    <form className="registro-formulario" onSubmit={handleSubmit}>
      <div className="registro-formulario-campos">
        <div className="registro-formulario-campo">
          <label htmlFor="registro-tipo">Tipo de operación</label>

          <select
            id="registro-tipo"
            value={tipo}
            onChange={(e) => handleCambiarTipo(e.target.value)}
            disabled={guardando}
          >
            <option value="gasto">Gasto</option>
            <option value="ingreso">Ingreso</option>
          </select>
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-banco">Banco</label>

          <select
            id="registro-banco"
            value={bancoId}
            onChange={(e) => setBancoId(e.target.value)}
            disabled={guardando || bancosFiltrados.length === 0}
            required
          >
            <option value="">Selecciona un banco</option>

            {bancosFiltrados.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombre}
              </option>
            ))}
          </select>

          {bancosFiltrados.length === 0 && (
            <small>
              No tienes bancos que permitan esta operación.
            </small>
          )}
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-categoria">Categoría</label>

          <select
            id="registro-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            disabled={guardando || categoriasFiltradas.length === 0}
            required
          >
            <option value="">Selecciona una categoría</option>

            {categoriasFiltradas.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>

          {categoriasFiltradas.length === 0 && (
            <small>
              No tienes categorías de este tipo. Crea una en Categorías.
            </small>
          )}
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-importe">Importe (€)</label>

          <input
            id="registro-importe"
            type="number"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            placeholder="0,00"
            min="0.01"
            step="0.01"
            required
            disabled={guardando}
          />
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-fecha">Fecha</label>

          <input
            id="registro-fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            disabled={guardando}
          />
        </div>

        <div className="registro-formulario-campo registro-formulario-campo-completo">
          <label htmlFor="registro-descripcion">
            Descripción (opcional)
          </label>

          <textarea
            id="registro-descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Añade una descripción..."
            maxLength={500}
            rows={3}
            disabled={guardando}
          />
        </div>
      </div>

      {error && (
        <p className="registro-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="registro-formulario-acciones">
        <button
          type="button"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={
            guardando ||
            bancosFiltrados.length === 0 ||
            categoriasFiltradas.length === 0
          }
        >
          {guardando
            ? 'Guardando...'
            : modoEdicion
              ? 'Guardar cambios'
              : 'Guardar registro'}
        </button>
      </div>
    </form>
  )
}
