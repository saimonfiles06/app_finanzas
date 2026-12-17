
import './InversionLista.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

function formatearFecha(fecha) {
  if (!fecha) return '—'

  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES')
}

export default function InversionLista({
  inversiones = [],
  bancos = [],
  onEditar,
  onEliminar
}) {
  function obtenerNombreBanco(id) {
    const banco = bancos.find(
      item => String(item.id) === String(id)
    )

    return banco?.nombre || 'Banco no disponible'
  }

  return (
    <section className="inversiones-lista">
      <div className="inversiones-lista-cabecera">
        <div>
          <h3>Historial de inversiones</h3>
          <p>
            Consulta y gestiona las inversiones realizadas.
          </p>
        </div>

        <span>
          {inversiones.length}{' '}
          {inversiones.length === 1 ? 'inversión' : 'inversiones'}
        </span>
      </div>

      {inversiones.length === 0 ? (
        <div className="inversiones-lista-vacia">
          <h4>No hay inversiones registradas</h4>
          <p>
            Cuando registres una inversión, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="inversiones-lista-elementos">
          {inversiones.map(inversion => (
            <article
              className="inversion-tarjeta"
              key={inversion.id}
            >
              <div className="inversion-tarjeta-informacion">
                <div className="inversion-tarjeta-icono">
                  <span>↗</span>
                </div>

                <div className="inversion-tarjeta-detalles">
                  <h4>
                    {inversion.descripcion || 'Inversión'}
                  </h4>

                  <p>
                    Desde {obtenerNombreBanco(inversion.banco_id)}
                  </p>
                </div>
              </div>

              <div className="inversion-tarjeta-final">
                <div className="inversion-tarjeta-datos">
                  <strong>
                    {formatoImporte.format(Number(inversion.importe))}
                  </strong>

                  <span>{formatearFecha(inversion.fecha)}</span>
                </div>

                <div className="inversion-tarjeta-acciones">
                  <button
                    type="button"
                    className="inversion-accion-editar"
                    onClick={() => onEditar(inversion)}
                    aria-label="Editar inversión"
                    title="Editar inversión"
                  >
                    <span>✎</span>
                  </button>

                  <button
                    type="button"
                    className="inversion-accion-eliminar"
                    onClick={() => onEliminar(inversion)}
                    aria-label="Eliminar inversión"
                    title="Eliminar inversión"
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
