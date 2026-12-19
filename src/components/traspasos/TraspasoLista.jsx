
import './TraspasoLista.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

function formatearFecha(fecha) {
  if (!fecha) return 'Sin fecha'

  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES')
}

export default function TraspasoLista({
  traspasos = [],
  bancos = [],
  onEditar,
  onEliminar
}) {
  function obtenerNombreBanco(bancoId) {
    const banco = bancos.find(
      item => Number(item.id) === Number(bancoId)
    )

    return banco?.nombre || 'Banco no disponible'
  }

  if (traspasos.length === 0) {
    return (
      <div className="traspaso-lista-vacia">
        <h3>No tienes traspasos registrados</h3>
        <p>
          Cuando realices una transferencia entre tus bancos,
          aparecerá aquí.
        </p>
      </div>
    )
  }

  return (
    <div className="traspaso-lista">
      <div className="traspaso-lista-cabecera">
        <h3>Historial de traspasos</h3>

        <span>
          {traspasos.length}{' '}
          {traspasos.length === 1 ? 'traspaso' : 'traspasos'}
        </span>
      </div>

      <div className="traspaso-lista-elementos">
        {traspasos.map(traspaso => (
          <article
            className="traspaso-tarjeta"
            key={traspaso.id}
          >
            <div className="traspaso-tarjeta-informacion">
              <div className="traspaso-tarjeta-icono">
                <span>↔</span>
              </div>

              <div className="traspaso-tarjeta-datos">
                <div className="traspaso-tarjeta-bancos">
                  <div>
                    <span className="traspaso-etiqueta">
                      Origen
                    </span>

                    <h4>
                      {obtenerNombreBanco(traspaso.banco_origen_id)}
                    </h4>
                  </div>

                  <span
                    className="traspaso-flecha"
                    aria-label="hacia"
                  >
                    →
                  </span>

                  <div>
                    <span className="traspaso-etiqueta">
                      Destino
                    </span>

                    <h4>
                      {obtenerNombreBanco(traspaso.banco_destino_id)}
                    </h4>
                  </div>
                </div>

                <p className="traspaso-tarjeta-fecha">
                  {formatearFecha(traspaso.fecha)}
                </p>

                {traspaso.descripcion && (
                  <p className="traspaso-tarjeta-descripcion">
                    {traspaso.descripcion}
                  </p>
                )}
              </div>
            </div>

            <div className="traspaso-tarjeta-final">
              <div className="traspaso-tarjeta-importe">
                {formatoImporte.format(Number(traspaso.importe))}
              </div>

              <div className="traspaso-tarjeta-acciones">
                <button
                  type="button"
                  className="traspaso-boton-editar"
                  onClick={() => onEditar?.(traspaso)}
                  aria-label="Editar traspaso"
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="traspaso-boton-eliminar"
                  onClick={() => onEliminar?.(traspaso)}
                  aria-label="Eliminar traspaso"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
