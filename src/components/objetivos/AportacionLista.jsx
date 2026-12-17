
import './AportacionLista.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

function formatearFecha(fecha) {
  if (!fecha) return '—'

  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES')
}

export default function AportacionLista({
  aportaciones = [],
  objetivos = [],
  bancos = [],
  onEditar,
  onEliminar
}) {
  function obtenerNombreObjetivo(id) {
    const objetivo = objetivos.find(
      item => String(item.id) === String(id)
    )

    return objetivo?.nombre || 'Objetivo no disponible'
  }

  function obtenerNombreBanco(id) {
    const banco = bancos.find(
      item => String(item.id) === String(id)
    )

    return banco?.nombre || 'Banco no disponible'
  }

  return (
    <section className="aportaciones-lista">
      <div className="aportaciones-lista-cabecera">
        <div>
          <h3>Historial de aportaciones</h3>
          <p>
            Consulta y gestiona las aportaciones realizadas a tus objetivos.
          </p>
        </div>

        <span>
          {aportaciones.length}{' '}
          {aportaciones.length === 1 ? 'aportación' : 'aportaciones'}
        </span>
      </div>

      {aportaciones.length === 0 ? (
        <div className="aportaciones-lista-vacia">
          <h4>No hay aportaciones registradas</h4>
          <p>
            Cuando realices una aportación, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="aportaciones-lista-elementos">
          {aportaciones.map(aportacion => (
            <article
              className="aportacion-tarjeta"
              key={aportacion.id}
            >
              <div className="aportacion-tarjeta-informacion">
                <div className="aportacion-tarjeta-icono">
                  <span>↗</span>
                </div>

                <div className="aportacion-tarjeta-detalles">
                  <h4>
                    {obtenerNombreObjetivo(aportacion.objetivo_id)}
                  </h4>

                  <p>
                    Desde {obtenerNombreBanco(aportacion.banco_id)}
                  </p>

                  {aportacion.descripcion && (
                    <span className="aportacion-tarjeta-descripcion">
                      {aportacion.descripcion}
                    </span>
                  )}
                </div>
              </div>

              <div className="aportacion-tarjeta-final">
                <div className="aportacion-tarjeta-datos">
                  <strong>
                    {formatoImporte.format(Number(aportacion.importe))}
                  </strong>

                  <span>{formatearFecha(aportacion.fecha)}</span>
                </div>

                <div className="aportacion-tarjeta-acciones">
                  <button
                    type="button"
                    className="aportacion-accion-editar"
                    onClick={() => onEditar(aportacion)}
                    aria-label="Editar aportación"
                    title="Editar aportación"
                  >
                    <span>✎</span>
                  </button>

                  <button
                    type="button"
                    className="aportacion-accion-eliminar"
                    onClick={() => onEliminar(aportacion)}
                    aria-label="Eliminar aportación"
                    title="Eliminar aportación"
                  >
                    <span>×</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
