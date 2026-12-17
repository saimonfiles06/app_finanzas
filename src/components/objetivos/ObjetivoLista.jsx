
import './ObjetivoLista.css'

const formatoImporte = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

function formatearFecha(fecha) {
  if (!fecha) return null

  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-ES')
}

export default function ObjetivoLista({
  objetivos = [],
  onEditar,
  onEliminar,
  onAportar
}) {
  if (objetivos.length === 0) {
    return (
      <div className="objetivo-lista-vacia">
        <h3>No tienes objetivos todavía</h3>
        <p>
          Crea tu primer objetivo y empieza a planificar tu ahorro.
        </p>
      </div>
    )
  }

  return (
    <div className="objetivo-lista">
      <div className="objetivo-lista-cabecera">
        <h3>Mis objetivos</h3>

        <span>
          {objetivos.length}{' '}
          {objetivos.length === 1 ? 'objetivo' : 'objetivos'}
        </span>
      </div>

      <div className="objetivo-lista-elementos">
        {objetivos.map(objetivo => {
          const saldo = Number(objetivo.saldo_actual || 0)
          const cantidad = Number(objetivo.cantidad_objetivo || 0)

          const progreso = objetivo.configurado && cantidad > 0
            ? Math.min((saldo / cantidad) * 100, 100)
            : 0

          const completado = objetivo.configurado &&
            cantidad > 0 &&
            saldo >= cantidad

          return (
            <article
              className="objetivo-tarjeta"
              key={objetivo.id}
            >
              <div className="objetivo-tarjeta-contenido">
                <div className="objetivo-tarjeta-cabecera">
                  <div className="objetivo-tarjeta-icono">
                    {objetivo.es_fondo_emergencia ? '🛡️' : '🎯'}
                  </div>

                  <div className="objetivo-tarjeta-titulo">
                    <h4>{objetivo.nombre}</h4>

                    {objetivo.es_fondo_emergencia && (
                      <span className="objetivo-etiqueta-emergencia">
                        Fondo de emergencia
                      </span>
                    )}

                    {completado && (
                      <span className="objetivo-etiqueta-completado">
                        Objetivo alcanzado
                      </span>
                    )}
                  </div>
                </div>

                <div className="objetivo-tarjeta-saldo">
                  <span>Saldo acumulado</span>

                  <strong>
                    {formatoImporte.format(saldo)}
                  </strong>
                </div>

                {objetivo.configurado ? (
                  <div className="objetivo-progreso">
                    <div className="objetivo-progreso-informacion">
                      <span>
                        De {formatoImporte.format(cantidad)}
                      </span>

                      <strong>
                        {progreso.toLocaleString('es-ES', {
                          maximumFractionDigits: 1
                        })}%
                      </strong>
                    </div>

                    <div
                      className="objetivo-progreso-barra"
                      role="progressbar"
                      aria-label={`Progreso de ${objetivo.nombre}`}
                      aria-valuenow={Math.min(progreso, 100)}
                      aria-valuemin="0"
                      aria-valuemax="100"
                    >
                      <div
                        className={`objetivo-progreso-relleno ${
                          completado ? 'completado' : ''
                        }`}
                        style={{ width: `${progreso}%` }}
                      />
                    </div>

                    <p className="objetivo-progreso-restante">
                      {completado
                        ? 'Has alcanzado tu objetivo.'
                        : `Te faltan ${formatoImporte.format(
                            Math.max(cantidad - saldo, 0)
                          )}`}
                    </p>
                  </div>
                ) : (
                  <p className="objetivo-sin-configurar">
                    Sin cantidad objetivo definida.
                  </p>
                )}

                {objetivo.fecha_objetivo && (
                  <p className="objetivo-tarjeta-fecha">
                    Fecha límite: {formatearFecha(objetivo.fecha_objetivo)}
                  </p>
                )}
              </div>

              <div className="objetivo-tarjeta-acciones">
                <button
                  type="button"
                  className="objetivo-accion-aportar"
                  onClick={() => onAportar(objetivo)}
                  aria-label={`Aportar a ${objetivo.nombre}`}
                >
                  Aportar
                </button>

                <button
                  type="button"
                  className="objetivo-accion-editar"
                  onClick={() => onEditar(objetivo)}
                  aria-label={`Editar ${objetivo.nombre}`}
                >
                  Editar
                </button>

                {!objetivo.es_fondo_emergencia && (
                  <button
                    type="button"
                    className="objetivo-accion-eliminar"
                    onClick={() => onEliminar(objetivo)}
                    aria-label={`Eliminar ${objetivo.nombre}`}
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
