
import './PresupuestoLista.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

export default function PresupuestoLista({
  presupuestos = [],
  onEditar,
  onEliminar
}) {
  return (
    <section className="presupuestos-lista">
      <div className="presupuestos-lista-cabecera">
        <div>
          <h3>Mis presupuestos</h3>
          <p>Controla el consumo de tus presupuestos.</p>
        </div>

        <span>
          {presupuestos.length}{' '}
          {presupuestos.length === 1 ? 'presupuesto' : 'presupuestos'}
        </span>
      </div>

      {presupuestos.length === 0 ? (
        <div className="presupuestos-lista-vacia">
          <h4>No hay presupuestos creados</h4>
          <p>
            Crea tu primer presupuesto para empezar a controlar tus gastos.
          </p>
        </div>
      ) : (
        <div className="presupuestos-lista-elementos">
          {presupuestos.map(presupuesto => {
            const limite = Number(presupuesto.limite)
            const gastado = Number(presupuesto.gastado || 0)
            const restante = limite - gastado
            const porcentaje = limite > 0
              ? (gastado / limite) * 100
              : 0

            const superado = gastado > limite
            const porcentajeVisual = Math.min(porcentaje, 100)

            const estado = superado
              ? 'superado'
              : porcentaje >= 80
                ? 'aviso'
                : 'correcto'

            return (
              <article
                className="presupuesto-tarjeta"
                key={presupuesto.id}
              >
                <div className="presupuesto-tarjeta-cabecera">
                  <div className="presupuesto-tarjeta-titulo">
                    <h4>
                      {presupuesto.categoria?.nombre || 'Categoría'}
                    </h4>

                    <span className="presupuesto-periodo">
                      {presupuesto.periodo === 'mensual'
                        ? 'Mensual'
                        : 'Anual'}
                    </span>
                  </div>

                  <div className="presupuesto-tarjeta-acciones">
                    <button
                      type="button"
                      className="presupuesto-accion-editar"
                      onClick={() => onEditar(presupuesto)}
                      aria-label={`Editar presupuesto de ${presupuesto.categoria?.nombre || 'categoría'}`}
                      title="Editar presupuesto"
                    >
                      Editar
                    </button>

                    <button
                      type="button"
                      className="presupuesto-accion-eliminar"
                      onClick={() => onEliminar(presupuesto)}
                      aria-label={`Eliminar presupuesto de ${presupuesto.categoria?.nombre || 'categoría'}`}
                      title="Eliminar presupuesto"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                <div className="presupuesto-tarjeta-importes">
                  <div>
                    <span>Gastado</span>
                    <strong>
                      {formatoImporte.format(gastado)}
                    </strong>
                  </div>

                  <div>
                    <span>Límite</span>
                    <strong>
                      {formatoImporte.format(limite)}
                    </strong>
                  </div>
                </div>

                <div
                  className={`presupuesto-progreso presupuesto-progreso-${estado}`}
                  role="progressbar"
                  aria-label={`Consumo del presupuesto de ${presupuesto.categoria?.nombre || 'categoría'}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(
                    Math.max(porcentaje, 0),
                    100
                  )}
                >
                  <div
                    className="presupuesto-progreso-relleno"
                    style={{ width: `${porcentajeVisual}%` }}
                  />
                </div>

                <div className="presupuesto-tarjeta-resumen">
                  <span>
                    {porcentaje.toFixed(1)} % consumido
                  </span>

                  <strong className={`presupuesto-estado-${estado}`}>
                    {superado
                      ? `Exceso: ${formatoImporte.format(Math.abs(restante))}`
                      : `Disponible: ${formatoImporte.format(restante)}`}
                  </strong>
                </div>

                {superado && (
                  <p className="presupuesto-aviso">
                    Has superado el límite de este presupuesto.
                  </p>
                )}

                {!superado && estado === 'aviso' && (
                  <p className="presupuesto-aviso">
                    Estás cerca de alcanzar el límite.
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
