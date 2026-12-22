import { useId, useState } from "react";
import "./ResumenGraficos.css";

const ANCHO = 1100;
const ALTO = 230;

const MARGEN = {
  superior: 16,
  inferior: 34,
  izquierdo: 48,
  derecho: 18,
};

const AREA = {
  ancho: ANCHO - MARGEN.izquierdo - MARGEN.derecho,
  alto: ALTO - MARGEN.superior - MARGEN.inferior,
};

const formatoEuro = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

const PALETA_CATEGORIAS = [
  "#4db8ea",
  "#5fd39c",
  "#f5b82e",
  "#f26d6d",
  "#a78bfa",
  "#fb923c",
  "#2dd4bf",
  "#f472b6",
];

const COLOR_OTRAS = "#a0aec0";

/* ------------------------------------------------------------------ */
/* Utilidades de escala y trazado                                      */
/* ------------------------------------------------------------------ */

function redondear(numero) {
  return String(Math.round(numero * 10) / 10).replace(".", ",");
}

// Etiquetas compactas del eje vertical: 650, 1,3K, 2,6K...
function formatearEje(valor) {
  const absoluto = Math.abs(valor);

  if (absoluto >= 1_000_000) return `${redondear(valor / 1_000_000)}M`;
  if (absoluto >= 1_000) return `${redondear(valor / 1_000)}K`;

  return redondear(valor);
}

function pasoBonito(rango) {
  const bruto = rango / 4;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const fraccion = bruto / potencia;

  let multiplo = 10;
  if (fraccion <= 1) multiplo = 1;
  else if (fraccion <= 2) multiplo = 2;
  else if (fraccion <= 2.5) multiplo = 2.5;
  else if (fraccion <= 5) multiplo = 5;

  return multiplo * potencia;
}

// Escala con marcas redondas que siempre incluye el cero.
function crearEscala(minimo, maximo) {
  const min = Math.min(0, minimo);
  const max = Math.max(0, maximo);
  const paso = pasoBonito(max - min || 4);

  const inferior = Math.floor(min / paso) * paso;
  const superior = Math.max(Math.ceil(max / paso) * paso, inferior + paso);
  const cantidad = Math.round((superior - inferior) / paso);

  return {
    inferior,
    superior,
    marcas: Array.from({ length: cantidad + 1 }, (_, i) => inferior + i * paso),
  };
}

function obtenerEtiqueta(dato, indice, total) {
  if (
    total <= 12 ||
    indice % Math.ceil(total / 10) === 0 ||
    indice === total - 1
  ) {
    return dato.etiqueta;
  }

  return "";
}

// Curva suave que no se pasa por encima ni por debajo de los puntos
// (interpolación monótona), para que no aparezcan valores negativos falsos.
function crearRutaSuave(puntos) {
  const n = puntos.length;

  if (n === 0) return "";
  if (n === 1) return `M ${puntos[0].x} ${puntos[0].y}`;

  const dx = [];
  const pendiente = [];

  for (let i = 0; i < n - 1; i += 1) {
    dx[i] = puntos[i + 1].x - puntos[i].x;
    pendiente[i] = (puntos[i + 1].y - puntos[i].y) / dx[i];
  }

  const tangente = new Array(n);
  tangente[0] = pendiente[0];
  tangente[n - 1] = pendiente[n - 2];

  for (let i = 1; i < n - 1; i += 1) {
    tangente[i] =
      pendiente[i - 1] * pendiente[i] <= 0
        ? 0
        : (pendiente[i - 1] + pendiente[i]) / 2;
  }

  for (let i = 0; i < n - 1; i += 1) {
    if (pendiente[i] === 0) {
      tangente[i] = 0;
      tangente[i + 1] = 0;
      continue;
    }

    const a = tangente[i] / pendiente[i];
    const b = tangente[i + 1] / pendiente[i];
    const suma = a * a + b * b;

    if (suma > 9) {
      const factor = 3 / Math.sqrt(suma);
      tangente[i] = factor * a * pendiente[i];
      tangente[i + 1] = factor * b * pendiente[i];
    }
  }

  let ruta = `M ${puntos[0].x} ${puntos[0].y}`;

  for (let i = 0; i < n - 1; i += 1) {
    const tercio = dx[i] / 3;

    ruta += ` C ${puntos[i].x + tercio} ${puntos[i].y + tangente[i] * tercio}, ${
      puntos[i + 1].x - tercio
    } ${puntos[i + 1].y - tangente[i + 1] * tercio}, ${puntos[i + 1].x} ${
      puntos[i + 1].y
    }`;
  }

  return ruta;
}

function crearRutaArea(rutaLinea, puntos, lineaBase) {
  if (puntos.length < 2) return "";

  const primero = puntos[0];
  const ultimo = puntos[puntos.length - 1];

  return `${rutaLinea} L ${ultimo.x} ${lineaBase} L ${primero.x} ${lineaBase} Z`;
}

/* ------------------------------------------------------------------ */
/* Gráfico de áreas                                                    */
/* ------------------------------------------------------------------ */

function GraficoAreas({ titulo, etiquetaPeriodo, datos, series }) {
  const identificador = useId();

  const [hover, setHover] = useState({ indice: null, x: 0, y: 0 });

  if (!datos || datos.length === 0) return null;

  const valores = datos.flatMap((dato) =>
    series.map((serie) => Number(dato[serie.clave]) || 0),
  );

  const escala = crearEscala(Math.min(...valores), Math.max(...valores));
  const rango = escala.superior - escala.inferior;

  const obtenerY = (valor) =>
    MARGEN.superior + ((escala.superior - valor) / rango) * AREA.alto;

  const obtenerX = (indice) =>
    MARGEN.izquierdo +
    (datos.length === 1
      ? AREA.ancho / 2
      : (AREA.ancho * indice) / (datos.length - 1));

  const yCero = obtenerY(0);
  const hayNegativos = escala.inferior < 0;

  const seriesPreparadas = series.map((serie, numero) => {
    const puntos = datos.map((dato, indice) => ({
      x: obtenerX(indice),
      y: obtenerY(Number(dato[serie.clave]) || 0),
    }));

    const rutaLinea = crearRutaSuave(puntos);

    return {
      ...serie,
      puntos,
      rutaLinea,
      rutaArea: crearRutaArea(rutaLinea, puntos, yCero),
      idDegradado: `${identificador}-${numero}`,
    };
  });

  function moverPuntero(evento) {
    const contenedor = evento.currentTarget;
    const svg = contenedor.querySelector("svg");

    if (!svg) return;

    const rectSvg = svg.getBoundingClientRect();
    if (rectSvg.width === 0) return;

    const rectContenedor = contenedor.getBoundingClientRect();
    const xSvg = (evento.clientX - rectSvg.left) * (ANCHO / rectSvg.width);

    const proporcion = Math.max(
      0,
      Math.min(1, (xSvg - MARGEN.izquierdo) / AREA.ancho),
    );

    const indice =
      datos.length === 1 ? 0 : Math.round(proporcion * (datos.length - 1));

    const anchoTooltip = 170;
    const xPuntero = evento.clientX - rectContenedor.left;

    // El aviso pasa al otro lado del puntero cuando no cabe a la derecha.
    const x =
      xPuntero + 16 + anchoTooltip > contenedor.clientWidth
        ? xPuntero - 16 - anchoTooltip
        : xPuntero + 16;

    setHover({
      indice,
      x: Math.max(4, x),
      y: Math.max(4, evento.clientY - rectContenedor.top - 20),
    });
  }

  function salirPuntero() {
    setHover((actual) => ({ ...actual, indice: null }));
  }

  const datoHover = hover.indice === null ? null : datos[hover.indice];

  return (
    <article className="resumen-grafico">
      <div className="resumen-grafico-cabecera">
        <h3>{titulo}</h3>

        {etiquetaPeriodo && (
          <span className="resumen-grafico-periodo">{etiquetaPeriodo}</span>
        )}

        {series.map((serie) => (
          <span
            className="resumen-grafico-serie"
            key={serie.clave}
            style={{ color: serie.color }}
          >
            <i style={{ backgroundColor: serie.color }} aria-hidden="true" />
            {serie.nombre}
          </span>
        ))}
      </div>

      <div
        className="resumen-grafico-contenido"
        onPointerMove={moverPuntero}
        onPointerLeave={salirPuntero}
      >
        <svg
          className="resumen-grafico-svg"
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          role="img"
          aria-label={`${titulo}${etiquetaPeriodo ? `, ${etiquetaPeriodo}` : ""}`}
        >
          <defs>
            {seriesPreparadas.map((serie) => (
              <linearGradient
                id={serie.idDegradado}
                key={serie.idDegradado}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor={serie.relleno || serie.color}
                  stopOpacity="0.32"
                />
                <stop
                  offset="100%"
                  stopColor={serie.relleno || serie.color}
                  stopOpacity="0.02"
                />
              </linearGradient>
            ))}
          </defs>

          {/* Cuadrícula horizontal y etiquetas del eje vertical */}
          {escala.marcas.map((marca) => {
            const y = obtenerY(marca);

            return (
              <g key={marca}>
                <line
                  x1={MARGEN.izquierdo}
                  y1={y}
                  x2={ANCHO - MARGEN.derecho}
                  y2={y}
                  className={
                    marca === 0 && hayNegativos
                      ? "resumen-grafico-eje-cero"
                      : "resumen-grafico-cuadricula"
                  }
                />

                <text
                  x={MARGEN.izquierdo - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="resumen-grafico-eje"
                >
                  {formatearEje(marca)}
                </text>
              </g>
            );
          })}

          {/* Cuadrícula vertical y etiquetas del eje horizontal */}
          {datos.map((dato, indice) => {
            const etiqueta = obtenerEtiqueta(dato, indice, datos.length);
            if (!etiqueta) return null;

            const x = obtenerX(indice);

            return (
              <g key={dato.clave}>
                <line
                  x1={x}
                  y1={MARGEN.superior}
                  x2={x}
                  y2={MARGEN.superior + AREA.alto}
                  className="resumen-grafico-cuadricula"
                />

                <text
                  x={x}
                  y={ALTO - 10}
                  textAnchor="middle"
                  className="resumen-grafico-eje"
                >
                  {etiqueta}
                </text>
              </g>
            );
          })}

          {/* Ejes */}
          <line
            x1={MARGEN.izquierdo}
            y1={MARGEN.superior}
            x2={MARGEN.izquierdo}
            y2={MARGEN.superior + AREA.alto}
            className="resumen-grafico-linea-eje"
          />
          <line
            x1={MARGEN.izquierdo}
            y1={MARGEN.superior + AREA.alto}
            x2={ANCHO - MARGEN.derecho}
            y2={MARGEN.superior + AREA.alto}
            className="resumen-grafico-linea-eje"
          />

          {/* Series */}
          {seriesPreparadas.map((serie) => (
            <g key={serie.clave}>
              <path
                d={serie.rutaArea}
                fill={`url(#${serie.idDegradado})`}
                stroke="none"
              />

              <path
                d={serie.rutaLinea}
                fill="none"
                stroke={serie.color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}

          {/* Guía y puntos del elemento señalado */}
          {datoHover && (
            <g>
              <line
                x1={obtenerX(hover.indice)}
                y1={MARGEN.superior}
                x2={obtenerX(hover.indice)}
                y2={MARGEN.superior + AREA.alto}
                className="resumen-grafico-guia"
              />

              {seriesPreparadas.map((serie) => (
                <circle
                  key={serie.clave}
                  cx={serie.puntos[hover.indice].x}
                  cy={serie.puntos[hover.indice].y}
                  r="3.5"
                  fill={serie.color}
                  className="resumen-grafico-punto"
                />
              ))}
            </g>
          )}
        </svg>

        {datoHover && (
          <div
            className="resumen-grafico-tooltip"
            style={{ left: hover.x, top: hover.y }}
            role="status"
          >
            <span className="resumen-grafico-tooltip-titulo">
              {datoHover.etiqueta}
            </span>

            {series.map((serie) => (
              <span
                className="resumen-grafico-tooltip-linea"
                key={serie.clave}
                style={{ color: serie.color }}
              >
                {serie.nombre}:{" "}
                {formatoEuro.format(Number(datoHover[serie.clave]) || 0)}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Gráfico circular por categorías                                     */
/* ------------------------------------------------------------------ */

// Se muestran las categorías principales y el resto se agrupa en "Otras".
function prepararSegmentos(categorias) {
  const ordenadas = [...categorias].sort((a, b) => b.importe - a.importe);

  const principales = ordenadas.slice(0, PALETA_CATEGORIAS.length);
  const resto = ordenadas.slice(PALETA_CATEGORIAS.length);

  const segmentos = principales.map((categoria, indice) => ({
    nombre: categoria.nombre,
    importe: categoria.importe,
    color: PALETA_CATEGORIAS[indice],
  }));

  if (resto.length > 0) {
    segmentos.push({
      nombre: "Otras",
      importe: resto.reduce((suma, categoria) => suma + categoria.importe, 0),
      color: COLOR_OTRAS,
    });
  }

  return segmentos;
}

function formatearPorcentaje(importe, total) {
  const porcentaje = (importe / total) * 100;

  if (porcentaje > 0 && porcentaje < 1) return "<1%";

  return `${Math.round(porcentaje)}%`;
}

function GraficoCircular({ titulo, categorias, textoVacio }) {
  const positivas = (categorias || []).filter((c) => c.importe > 0);
  const total = positivas.reduce((suma, categoria) => suma + categoria.importe, 0);

  const tamano = 180;
  const centro = tamano / 2;
  const radio = 64;
  const grosor = 26;
  const circunferencia = 2 * Math.PI * radio;

  // Cada segmento guarda dónde empieza (fracción acumulada del círculo).
  const segmentos = (total > 0 ? prepararSegmentos(positivas) : []).map(
    (segmento, indice, lista) => ({
      ...segmento,
      inicio:
        lista
          .slice(0, indice)
          .reduce((suma, anterior) => suma + anterior.importe, 0) / total,
    }),
  );

  return (
    <article className="resumen-grafico resumen-grafico-circular">
      <div className="resumen-grafico-cabecera">
        <h3>{titulo}</h3>
      </div>

      {segmentos.length === 0 ? (
        <p className="resumen-grafico-vacio">{textoVacio}</p>
      ) : (
        <>
          <svg
            className="resumen-grafico-donut"
            viewBox={`0 0 ${tamano} ${tamano}`}
            role="img"
            aria-label={titulo}
          >
            <g transform={`rotate(-90 ${centro} ${centro})`}>
              {segmentos.map((segmento) => {
                const fraccion = segmento.importe / total;
                const largoTotal = fraccion * circunferencia;
                const hueco = segmentos.length > 1 ? Math.min(2, largoTotal / 2) : 0;
                const largo = largoTotal - hueco;
                const desplazamiento = -segmento.inicio * circunferencia;

                return (
                  <circle
                    key={segmento.nombre}
                    cx={centro}
                    cy={centro}
                    r={radio}
                    fill="none"
                    stroke={segmento.color}
                    strokeWidth={grosor}
                    strokeDasharray={`${largo} ${circunferencia - largo}`}
                    strokeDashoffset={desplazamiento}
                  >
                    <title>
                      {`${segmento.nombre}: ${formatoEuro.format(segmento.importe)} (${formatearPorcentaje(segmento.importe, total)})`}
                    </title>
                  </circle>
                );
              })}
            </g>
          </svg>

          <ul className="resumen-grafico-leyenda-categorias">
            {segmentos.map((segmento) => (
              <li key={segmento.nombre}>
                <i
                  style={{ backgroundColor: segmento.color }}
                  aria-hidden="true"
                />
                <span>{`${segmento.nombre} · ${formatearPorcentaje(segmento.importe, total)}`}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Conjunto de gráficos del resumen                                    */
/* ------------------------------------------------------------------ */

export default function ResumenGraficos({
  datos,
  categorias,
  etiquetaPeriodo,
}) {
  if (!datos || datos.length === 0) return null;

  return (
    <>
      {categorias && (
        <section className="resumen-seccion">
          <div className="resumen-seccion-cabecera">
            <h2>Categorías del periodo</h2>

            {etiquetaPeriodo && <span>{etiquetaPeriodo}</span>}
          </div>

          <div className="resumen-graficos-circulares">
            <GraficoCircular
              titulo="Ingresos por categoría"
              categorias={categorias.ingresos}
              textoVacio="No hay ingresos en este periodo."
            />

            <GraficoCircular
              titulo="Gastos por categoría"
              categorias={categorias.gastos}
              textoVacio="No hay gastos en este periodo."
            />
          </div>
        </section>
      )}

      <section className="resumen-seccion resumen-seccion-graficos">
        <div className="resumen-seccion-cabecera">
          <h2>Evolución financiera</h2>
        </div>

        <GraficoAreas
          titulo="Ingresos y gastos"
          etiquetaPeriodo={etiquetaPeriodo}
          datos={datos}
          series={[
            { clave: "ingresos", nombre: "Ingresos", color: "#2f9e77" },
            { clave: "gastos", nombre: "Gastos", color: "#b3124f" },
          ]}
        />

        <GraficoAreas
          titulo="Balance"
          etiquetaPeriodo={etiquetaPeriodo}
          datos={datos}
          series={[
            {
              clave: "balance",
              nombre: "Balance",
              color: "#8b4fc9",
              relleno: "#3fae7f",
            },
          ]}
        />

        <GraficoAreas
          titulo="Ahorro e inversión"
          etiquetaPeriodo={etiquetaPeriodo}
          datos={datos}
          series={[
            { clave: "ahorro", nombre: "Ahorro", color: "#38b2e0" },
            { clave: "inversion", nombre: "Inversión", color: "#e5b422" },
          ]}
        />
      </section>
    </>
  );
}