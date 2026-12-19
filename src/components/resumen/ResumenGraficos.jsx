import './ResumenGraficos.css'
const ANCHO = 760
const ALTO = 270

const MARGEN = {
  superior: 20,
  inferior: 42,
  izquierdo: 65,
  derecho: 15
}

const formatoEuro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

const formatoCompacto = new Intl.NumberFormat('es-ES', {
  notation: 'compact',
  maximumFractionDigits: 1
})

function obtenerGeometria() {
  return {
    ancho: ANCHO - MARGEN.izquierdo - MARGEN.derecho,
    alto: ALTO - MARGEN.superior - MARGEN.inferior
  }
}

function obtenerEtiqueta(dato, indice, total) {
  if (total <= 12 || indice % 5 === 0 || indice === total - 1) {
    return dato.etiqueta
  }

  return ''
}

function GraficoComparativo({
  titulo,
  descripcion,
  datos,
  serieA,
  serieB
}) {
  const { ancho, alto } = obtenerGeometria()

  const maximo = Math.max(
    1,
    ...datos.flatMap(dato => [
      dato[serieA.clave],
      dato[serieB.clave]
    ])
  )

  const espacio = ancho / Math.max(datos.length, 1)
  const anchoBarra = Math.max(3, Math.min(18, espacio * 0.28))

  const niveles = [0, 0.25, 0.5, 0.75, 1]

  return (
    <article className="resumen-grafico">
      <div className="resumen-grafico-cabecera">
        <h3>{titulo}</h3>
        <p>{descripcion}</p>
      </div>

      <div className="resumen-grafico-contenido">
        <svg
          className="resumen-grafico-svg"
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          role="img"
          aria-label={titulo}
        >
          {niveles.map(nivel => {
            const y = MARGEN.superior + alto * (1 - nivel)

            return (
              <g key={nivel}>
                <line
                  x1={MARGEN.izquierdo}
                  y1={y}
                  x2={ANCHO - MARGEN.derecho}
                  y2={y}
                  className="resumen-grafico-cuadricula"
                />

                <text
                  x={MARGEN.izquierdo - 9}
                  y={y + 4}
                  textAnchor="end"
                  className="resumen-grafico-eje"
                >
                  {formatoCompacto.format(maximo * nivel)}
                </text>
              </g>
            )
          })}

          {datos.map((dato, indice) => {
            const centro = MARGEN.izquierdo + espacio * (indice + 0.5)

            const valorA = dato[serieA.clave] || 0
            const valorB = dato[serieB.clave] || 0

            const alturaA = (valorA / maximo) * alto
            const alturaB = (valorB / maximo) * alto

            const xA = centro - anchoBarra - 2
            const xB = centro + 2

            return (
              <g key={dato.clave}>
                {valorA > 0 && (
                  <rect
                    x={xA}
                    y={MARGEN.superior + alto - alturaA}
                    width={anchoBarra}
                    height={alturaA}
                    rx="3"
                    className="resumen-barra-ingresos"
                  >
                    <title>
                      {serieA.nombre}: {formatoEuro.format(valorA)}
                    </title>
                  </rect>
                )}

                {valorB > 0 && (
                  <rect
                    x={xB}
                    y={MARGEN.superior + alto - alturaB}
                    width={anchoBarra}
                    height={alturaB}
                    rx="3"
                    className="resumen-barra-gastos"
                  >
                    <title>
                      {serieB.nombre}: {formatoEuro.format(valorB)}
                    </title>
                  </rect>
                )}

                {obtenerEtiqueta(dato, indice, datos.length) && (
                  <text
                    x={centro}
                    y={ALTO - 15}
                    textAnchor="middle"
                    className="resumen-grafico-eje"
                  >
                    {obtenerEtiqueta(dato, indice, datos.length)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="resumen-grafico-leyenda">
        <span>
          <i className="resumen-leyenda-ingresos" />
          {serieA.nombre}
        </span>

        <span>
          <i className="resumen-leyenda-gastos" />
          {serieB.nombre}
        </span>
      </div>
    </article>
  )
}

function GraficoBalance({ datos }) {
  const { ancho, alto } = obtenerGeometria()

  const maximo = Math.max(
    1,
    ...datos.map(dato => Math.abs(dato.balance))
  )

  const espacio = ancho / Math.max(datos.length, 1)
  const anchoBarra = Math.max(3, Math.min(22, espacio * 0.55))

  const centroY = MARGEN.superior + alto / 2

  return (
    <article className="resumen-grafico">
      <div className="resumen-grafico-cabecera">
        <h3>Evolución del balance</h3>
        <p>Resultado neto de cada día o mes.</p>
      </div>

      <div className="resumen-grafico-contenido">
        <svg
          className="resumen-grafico-svg"
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          role="img"
          aria-label="Evolución del balance"
        >
          {[-1, -0.5, 0, 0.5, 1].map(nivel => {
            const y = centroY - nivel * (alto / 2)

            return (
              <g key={nivel}>
                <line
                  x1={MARGEN.izquierdo}
                  y1={y}
                  x2={ANCHO - MARGEN.derecho}
                  y2={y}
                  className={
                    nivel === 0
                      ? 'resumen-grafico-cero'
                      : 'resumen-grafico-cuadricula'
                  }
                />

                <text
                  x={MARGEN.izquierdo - 9}
                  y={y + 4}
                  textAnchor="end"
                  className="resumen-grafico-eje"
                >
                  {formatoCompacto.format(maximo * nivel)}
                </text>
              </g>
            )
          })}

          {datos.map((dato, indice) => {
            const valor = dato.balance || 0
            const altura = Math.abs(valor) / maximo * (alto / 2)
            const x = MARGEN.izquierdo + espacio * (indice + 0.5) - anchoBarra / 2
            const y = valor >= 0 ? centroY - altura : centroY

            return (
              <g key={dato.clave}>
                {valor !== 0 && (
                  <rect
                    x={x}
                    y={y}
                    width={anchoBarra}
                    height={altura}
                    rx="3"
                    className={
                      valor >= 0
                        ? 'resumen-barra-positivo'
                        : 'resumen-barra-negativo'
                    }
                  >
                    <title>
                      {dato.etiqueta}: {formatoEuro.format(valor)}
                    </title>
                  </rect>
                )}

                {obtenerEtiqueta(dato, indice, datos.length) && (
                  <text
                    x={MARGEN.izquierdo + espacio * (indice + 0.5)}
                    y={ALTO - 15}
                    textAnchor="middle"
                    className="resumen-grafico-eje"
                  >
                    {obtenerEtiqueta(dato, indice, datos.length)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="resumen-grafico-leyenda">
        <span>
          <i className="resumen-leyenda-positivo" />
          Balance positivo
        </span>

        <span>
          <i className="resumen-leyenda-negativo" />
          Balance negativo
        </span>
      </div>
    </article>
  )
}

export default function ResumenGraficos({ datos }) {
  if (!datos || datos.length === 0) return null

  return (
    <section className="resumen-seccion resumen-seccion-graficos">
      <div className="resumen-seccion-cabecera">
        <h2>Evolución financiera</h2>
      </div>

      <GraficoComparativo
        titulo="Ingresos y gastos"
        descripcion="Comparativa de entradas y salidas de dinero."
        datos={datos}
        serieA={{
          clave: 'ingresos',
          nombre: 'Ingresos'
        }}
        serieB={{
          clave: 'gastos',
          nombre: 'Gastos'
        }}
      />

      <GraficoBalance datos={datos} />

      <GraficoComparativo
        titulo="Ahorro e inversiones"
        descripcion="Aportaciones realizadas en cada intervalo."
        datos={datos}
        serieA={{
          clave: 'ahorro',
          nombre: 'Ahorro'
        }}
        serieB={{
          clave: 'inversion',
          nombre: 'Inversiones'
        }}
      />
    </section>
  )
}
