
import { useState } from 'react'
import './ResumenGraficos.css'

const ANCHO = 760
const ALTO = 300

const MARGEN = {
  superior: 22,
  inferior: 44,
  izquierdo: 68,
  derecho: 16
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
  if (
    total <= 12
    || indice % Math.ceil(total / 10) === 0
    || indice === total - 1
  ) {
    return dato.etiqueta
  }

  return ''
}

function obtenerPuntos(datos, obtenerY) {
  const { ancho } = obtenerGeometria()

  return datos.map((dato, indice) => ({
    x: MARGEN.izquierdo + (
      datos.length === 1
        ? ancho / 2
        : ancho * indice / (datos.length - 1)
    ),
    y: obtenerY(dato),
    dato
  }))
}

function crearRutaLinea(puntos) {
  return puntos
    .map((punto, indice) => (
      `${indice === 0 ? 'M' : 'L'} ${punto.x} ${punto.y}`
    ))
    .join(' ')
}

function crearRutaArea(puntos, lineaBase) {
  if (puntos.length === 0) return ''

  return [
    `M ${puntos[0].x} ${lineaBase}`,
    ...puntos.map(punto => `L ${punto.x} ${punto.y}`),
    `L ${puntos[puntos.length - 1].x} ${lineaBase}`,
    'Z'
  ].join(' ')
}

function TooltipGrafico({ datos, posicion, tipo, series }) {
  if (posicion.indice === null) return null

  const dato = datos[posicion.indice]

  if (!dato) return null

  const valores = tipo === 'balance'
    ? [{
        nombre: 'Balance',
        valor: dato.balance,
        color: '#2563eb'
      }]
    : series.map(serie => ({
        nombre: serie.nombre,
        valor: dato[serie.clave] || 0,
        color: serie.color
      }))

  return (
    <div
      className="resumen-grafico-tooltip"
      style={{
        left: posicion.x,
        top: posicion.y
      }}
      role="status"
    >
      <strong>{dato.etiqueta}</strong>

      {valores.map(valor => (
        <div
          className="resumen-grafico-tooltip-linea"
          key={valor.nombre}
        >
          <i
            style={{ backgroundColor: valor.color }}
            aria-hidden="true"
          />
          <span>
            {valor.nombre}: {formatoEuro.format(valor.valor || 0)}
          </span>
        </div>
      ))}
    </div>
  )
}

function GraficoAreas({
  titulo,
  descripcion,
  datos,
  series,
  tipo = 'comparativo'
}) {
  const [posicion, setPosicion] = useState({
    indice: null,
    x: 0,
    y: 0
  })

  const { ancho, alto } = obtenerGeometria()
  const esBalance = tipo === 'balance'

  if (!datos || datos.length === 0) return null

  const valoresBalance = datos.map(dato => Number(dato.balance) || 0)

  const maximo = Math.max(
    1,
    ...datos.flatMap(dato => (
      esBalance
        ? [Math.abs(Number(dato.balance) || 0)]
        : series.map(serie => Number(dato[serie.clave]) || 0)
    ))
  ) * 1.1

  const minimo = esBalance ? -maximo : 0
  const maximoEscala = maximo

  const obtenerY = valor => {
    if (esBalance) {
      return MARGEN.superior
        + ((maximoEscala - valor) / (maximoEscala - minimo)) * alto
    }

    return MARGEN.superior + alto - (valor / maximo) * alto
  }

  const yBase = esBalance
    ? obtenerY(0)
    : MARGEN.superior + alto

  const seriesPreparadas = esBalance
    ? [{
        clave: 'balance',
        nombre: 'Balance',
        color: '#2563eb',
        relleno: 'rgba(37, 99, 235, 0.18)'
      }]
    : series

  const puntosSeries = seriesPreparadas.map(serie => {
    const puntos = obtenerPuntos(
      datos,
      dato => obtenerY(Number(dato[serie.clave]) || 0)
    )

    return {
      ...serie,
      puntos,
      rutaLinea: crearRutaLinea(puntos),
      rutaArea: crearRutaArea(puntos, yBase)
    }
  })

  function mostrarTooltip(evento) {
    const svg = evento.currentTarget.querySelector('svg')
    const contenedor = evento.currentTarget

    if (!svg || datos.length === 0) return

    const rectSvg = svg.getBoundingClientRect()
    const rectContenedor = contenedor.getBoundingClientRect()

    const escalaX = ANCHO / rectSvg.width
    const xSvg = (evento.clientX - rectSvg.left) * escalaX

    const inicio = MARGEN.izquierdo
    const final = ANCHO - MARGEN.derecho

    const proporcion = Math.max(
      0,
      Math.min(1, (xSvg - inicio) / (final - inicio))
    )

    const indice = datos.length === 1
      ? 0
      : Math.round(proporcion * (datos.length - 1))

    const xTooltip = evento.clientX - rectContenedor.left + 14
    const yTooltip = evento.clientY - rectContenedor.top + 14

    const anchoTooltip = 225
    const altoTooltip = 95

    setPosicion({
      indice,
      x: Math.max(
        8,
        Math.min(
          xTooltip,
          contenedor.clientWidth - anchoTooltip - 8
        )
      ),
      y: Math.max(
        8,
        Math.min(
          yTooltip,
          contenedor.clientHeight - altoTooltip - 8
        )
      )
    })
  }

  function ocultarTooltip() {
    setPosicion(actual => ({
      ...actual,
      indice: null
    }))
  }

  return (
    <article className="resumen-grafico">
      <div className="resumen-grafico-cabecera">
        <h3>{titulo}</h3>
        <p>{descripcion}</p>
      </div>

      <div
        className="resumen-grafico-contenido"
        onPointerMove={mostrarTooltip}
        onPointerLeave={ocultarTooltip}
      >
        <svg
          className="resumen-grafico-svg"
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          role="img"
          aria-label={titulo}
        >
          {Array.from({ length: 5 }, (_, indice) => {
            const proporcion = indice / 4
            const valor = esBalance
              ? maximo - (maximo - minimo) * proporcion
              : maximo * (1 - proporcion)

            const y = esBalance
              ? obtenerY(valor)
              : MARGEN.superior + alto * proporcion

            return (
              <g key={indice}>
                <line
                  x1={MARGEN.izquierdo}
                  y1={y}
                  x2={ANCHO - MARGEN.derecho}
                  y2={y}
                  className={
                    esBalance && indice === 2
                      ? 'resumen-grafico-eje-cero'
                      : 'resumen-grafico-cuadricula'
                  }
                />

                <text
                  x={MARGEN.izquierdo - 9}
                  y={y + 4}
                  textAnchor="end"
                  className="resumen-grafico-eje"
                >
                  {formatoCompacto.format(valor)} €
                </text>
              </g>
            )
          })}

          {puntosSeries.map(serie => (
            <g key={serie.clave}>
              <path
                d={serie.rutaArea}
                fill={serie.relleno}
                stroke="none"
              />

              <path
                d={serie.rutaLinea}
                fill="none"
                stroke={serie.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {serie.puntos.map((punto, indice) => {
                const valor = Number(
                  punto.dato[serie.clave]
                ) || 0

                if (valor === 0) return null

                return (
                  <circle
                    key={punto.dato.clave || indice}
                    cx={punto.x}
                    cy={punto.y}
                    r="3.5"
                    fill={serie.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                )
              })}
            </g>
          ))}

          {datos.map((dato, indice) => {
            const puntos = puntosSeries[0]?.puntos || []
            const punto = puntos[indice]

            if (!punto) return null

            const etiqueta = obtenerEtiqueta(
              dato,
              indice,
              datos.length
            )

            if (!etiqueta) return null

            return (
              <text
                key={dato.clave}
                x={punto.x}
                y={ALTO - 14}
                textAnchor="middle"
                className="resumen-grafico-eje"
              >
                {etiqueta}
              </text>
            )
          })}
        </svg>

        <TooltipGrafico
          datos={datos}
          posicion={posicion}
          tipo={tipo}
          series={seriesPreparadas}
        />
      </div>

      <div className="resumen-grafico-leyenda">
        {seriesPreparadas.map(serie => (
          <span key={serie.clave}>
            <i style={{ backgroundColor: serie.color }} />
            {serie.nombre}
          </span>
        ))}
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

      <GraficoAreas
        titulo="Ingresos y gastos"
        descripcion="Evolución de las entradas y salidas de dinero."
        datos={datos}
        series={[
          {
            clave: 'ingresos',
            nombre: 'Ingresos',
            color: '#16a34a',
            relleno: 'rgba(22, 163, 74, 0.20)'
          },
          {
            clave: 'gastos',
            nombre: 'Gastos',
            color: '#dc2626',
            relleno: 'rgba(220, 38, 38, 0.18)'
          }
        ]}
      />

      <GraficoAreas
        titulo="Balance"
        descripcion="Resultado neto de cada día o mes: ingresos menos gastos."
        datos={datos}
        tipo="balance"
      />

      <GraficoAreas
        titulo="Ahorro e inversiones"
        descripcion="Aportaciones realizadas en cada intervalo."
        datos={datos}
        series={[
          {
            clave: 'ahorro',
            nombre: 'Ahorro',
            color: '#0284c7',
            relleno: 'rgba(56, 189, 248, 0.22)'
          },
          {
            clave: 'inversion',
            nombre: 'Inversión',
            color: '#b7791f',
            relleno: 'rgba(212, 160, 23, 0.20)'
          }
        ]}
      />
    </section>
  )
}
