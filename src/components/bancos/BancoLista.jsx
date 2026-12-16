
import './BancoLista.css'

export default function BancoLista({
  bancos = [],
  onEditar,
  onEliminar
}) {
  if (bancos.length === 0) {
    return (
      <div className="banco-lista-vacia">
        <h3>No tienes bancos registrados</h3>
        <p>
          Añade tu primer banco para empezar a gestionar
          tus cuentas y saldos.
        </p>
      </div>
    )
  }

  return (
    <div className="banco-lista">
      <div className="banco-lista-cabecera">
        <h3>Mis bancos</h3>
        <span>
          {bancos.length} {bancos.length === 1 ? 'banco' : 'bancos'}
        </span>
      </div>

      <div className="banco-lista-elementos">
        {bancos.map((banco) => (
          <article className="banco-tarjeta" key={banco.id}>
            <div className="banco-tarjeta-informacion">
              <div className="banco-tarjeta-icono">
                <span>€</span>
              </div>

              <div className="banco-tarjeta-datos">
                <h4>{banco.nombre}</h4>

                <p className="banco-tarjeta-saldo">
                  Saldo inicial:{' '}
                  {Number(banco.saldo_inicial).toLocaleString('es-ES', {
                    style: 'currency',
                    currency: 'EUR'
                  })}
                </p>

                <p className="banco-tarjeta-fecha">
                  Desde: {new Date(
                    `${banco.fecha_inicial}T00:00:00`
                  ).toLocaleDateString('es-ES')}
                </p>

                <div className="banco-tarjeta-permisos">
                  {banco.permite_ingresos && (
                    <span className="banco-permiso ingreso">
                      Ingresos
                    </span>
                  )}

                  {banco.permite_gastos && (
                    <span className="banco-permiso gasto">
                      Gastos
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="banco-tarjeta-acciones">
              <button
                type="button"
                className="banco-accion-editar"
                onClick={() => onEditar(banco)}
                aria-label={`Editar ${banco.nombre}`}
              >
                Editar
              </button>

              <button
                type="button"
                className="banco-accion-eliminar"
                onClick={() => onEliminar(banco)}
                aria-label={`Eliminar ${banco.nombre}`}
              >
                Eliminar
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
