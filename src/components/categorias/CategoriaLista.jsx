
import './CategoriaLista.css'

export default function CategoriaLista({
  categorias = [],
  tipo,
  onEditar,
  onEliminar
}) {
  const esIngreso = tipo === 'ingreso'

  const titulo = esIngreso ? 'Ingresos' : 'Gastos'

  if (categorias.length === 0) {
    return (
      <section className="categoria-lista">
        <div className="categoria-lista-cabecera">
          <h2>{titulo}</h2>
          <span className="categoria-lista-contador">0</span>
        </div>

        <div className="categoria-lista-vacia">
          <p>
            No tienes categorías de {titulo.toLowerCase()} todavía.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="categoria-lista">
      <div className="categoria-lista-cabecera">
        <h2>{titulo}</h2>

        <span className="categoria-lista-contador">
          {categorias.length}
        </span>
      </div>

      <div className="categoria-lista-elementos">
        {categorias.map((categoria) => (
          <article
            className="categoria-lista-elemento"
            key={categoria.id}
          >
            <div className="categoria-lista-informacion">
              <span className="categoria-lista-nombre">
                {categoria.nombre}
              </span>
            </div>

            <div className="categoria-lista-acciones">
              <button
                type="button"
                className="categoria-lista-editar"
                onClick={() => onEditar(categoria)}
                aria-label={`Editar ${categoria.nombre}`}
                title="Editar categoría"
              >
                Editar
              </button>

              <button
                type="button"
                className="categoria-lista-eliminar"
                onClick={() => onEliminar(categoria)}
                aria-label={`Eliminar ${categoria.nombre}`}
                title="Eliminar categoría"
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
