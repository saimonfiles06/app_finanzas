import { useEffect, useState } from "react";

import {
  listarPeriodosIngresosGastos,
  obtenerAnalisisIngresosGastos,
} from "../../services/analisisIngresosGastosService";

import { listarBancos } from "../../services/bancosService";
import { listarCategorias } from "../../services/categoriasService";
import "./IngresosGastos.css";

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

const formatoPorcentaje = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatearPeriodo(periodo, rango) {
  if (rango === "anual") return periodo;

  const [anio, mes] = periodo.split("-").map(Number);

  const fecha = new Date(Date.UTC(anio, mes - 1, 1));

  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(fecha);
}

function formatearVariacion(variacion) {
  if (variacion.porcentaje === null) {
    return "Sin referencia anterior";
  }

  const signo =
    variacion.diferencia > 0 ? "+" : variacion.diferencia < 0 ? "−" : "";

  return `${signo}${formatoImporte.format(
    Math.abs(variacion.diferencia),
  )} (${signo}${formatoPorcentaje.format(Math.abs(variacion.porcentaje))} %)`;
}

function obtenerClaseVariacion(valor, invertir = false) {
  if (valor === 0) return "neutral";

  const favorable = invertir ? valor < 0 : valor > 0;

  return favorable ? "favorable" : "desfavorable";
}

function Indicador({ titulo, importe, variacion, tipo, descripcion }) {
  const clase = variacion
    ? obtenerClaseVariacion(variacion.diferencia, tipo === "gasto")
    : "neutral";

  return (
    <article className={`ig-indicador ig-indicador-${tipo}`}>
      <span className="ig-indicador-titulo">{titulo}</span>

      <strong className="ig-indicador-importe">
        {formatoImporte.format(importe)}
      </strong>

      {variacion && (
        <div className={`ig-variacion ${clase}`}>
          <span>{formatearVariacion(variacion)}</span>
          <small>respecto al periodo anterior</small>
        </div>
      )}

      {descripcion && (
        <span className="ig-indicador-descripcion">{descripcion}</span>
      )}
    </article>
  );
}

function DesgloseCategorias({ titulo, categorias, total, tipo }) {
  return (
    <section className="ig-categorias">
      <div className="ig-categorias-cabecera">
        <h3>{titulo}</h3>
        <strong>{formatoImporte.format(total)}</strong>
      </div>

      {categorias.length === 0 ? (
        <p className="ig-sin-categorias">No hay operaciones en este periodo.</p>
      ) : (
        <div className="ig-categorias-lista">
          {categorias.map((categoria) => (
            <article className="ig-categoria" key={categoria.id}>
              <div className="ig-categoria-informacion">
                <strong>{categoria.nombre}</strong>

                <span>{formatoImporte.format(categoria.importe)}</span>
              </div>

              <div className="ig-categoria-barra-fondo">
                <div
                  className={`ig-categoria-barra ig-categoria-barra-${tipo}`}
                  style={{
                    width: `${Math.min(categoria.porcentaje, 100)}%`,
                  }}
                />
              </div>

              <span className="ig-categoria-porcentaje">
                {formatoPorcentaje.format(categoria.porcentaje)} %
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default function IngresosGastos() {
  const [rango, setRango] = useState("mensual");
  const [periodos, setPeriodos] = useState({
    meses: [],
    anios: [],
  });

  const [periodo, setPeriodo] = useState("");
  const [bancos, setBancos] = useState([]);
  const [bancoId, setBancoId] = useState("");
  const [categorias, setCategorias] = useState([]);
  const [categoriaId, setCategoriaId] = useState("");
  const [analisisCargado, setAnalisis] = useState(null);

  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoAnalisis, setCargandoAnalisis] = useState(false);

  const [error, setError] = useState("");

  // Cargar periodos y bancos disponibles.
  useEffect(() => {
    let activo = true;

    async function cargarDatosIniciales() {
      try {
        setCargandoInicial(true);
        setError("");

        const [datosPeriodos, datosBancos, datosCategorias] = await Promise.all(
          [listarPeriodosIngresosGastos(), listarBancos(), listarCategorias()],
        );

        if (!activo) return;

        setPeriodos(datosPeriodos);
        setBancos(datosBancos);
        setCategorias(datosCategorias);
        const fechaActual = new Date();
        const mesActual = [
          fechaActual.getFullYear(),
          String(fechaActual.getMonth() + 1).padStart(2, "0"),
        ].join("-");

        const periodoInicial = datosPeriodos.meses.includes(mesActual)
          ? mesActual
          : datosPeriodos.meses[0] || "";

        setPeriodo(periodoInicial);
      } catch (err) {
        if (activo) {
          setError(err.message || "No se han podido cargar los datos.");
        }
      } finally {
        if (activo) setCargandoInicial(false);
      }
    }

    cargarDatosIniciales();

    return () => {
      activo = false;
    };
  }, []);

  // Consultar el análisis al cambiar los filtros.
  useEffect(() => {
    if (!periodo) return;

    let activo = true;

    async function cargarAnalisis() {
      try {
        setCargandoAnalisis(true);
        setError("");

        const resultado = await obtenerAnalisisIngresosGastos({
          rango,
          periodo,
          bancoId,
          categoriaId,
        });

        if (activo) setAnalisis(resultado);
      } catch (err) {
        if (activo) {
          setAnalisis(null);
          setError(err.message || "No se ha podido obtener el análisis.");
        }
      } finally {
        if (activo) setCargandoAnalisis(false);
      }
    }

    cargarAnalisis();

    return () => {
      activo = false;
    };
  }, [rango, periodo, bancoId, categoriaId]);
  // Sin periodo seleccionado no se muestra ningún análisis.
  const analisis = periodo ? analisisCargado : null;
  const periodosDisponibles =
    rango === "mensual" ? periodos.meses : periodos.anios;
  const categoriaSeleccionada = categorias.find(
    (categoria) => String(categoria.id) === String(categoriaId),
  );
  function cambiarRango(nuevoRango) {
    setRango(nuevoRango);

    const nuevosPeriodos =
      nuevoRango === "mensual" ? periodos.meses : periodos.anios;

    setPeriodo(nuevosPeriodos[0] || "");
  }

  if (cargandoInicial) {
    return (
      <section className="ingresos-gastos">
        <p className="ig-estado">Cargando análisis financiero...</p>
      </section>
    );
  }

  return (
    <section className="ingresos-gastos">
      <header className="ig-cabecera">
        <p>
          Analiza tus ingresos, gastos y balance por periodo, categoría y banco.
        </p>
      </header>

      <div className="ig-filtros">
        <div className="ig-filtro">
          <label htmlFor="ig-rango">Periodo</label>

          <select
            id="ig-rango"
            value={rango}
            onChange={(e) => cambiarRango(e.target.value)}
          >
            <option value="mensual">Mensual</option>
            <option value="anual">Anual</option>
          </select>
        </div>

        <div className="ig-filtro">
          <label htmlFor="ig-periodo">
            {rango === "mensual" ? "Mes" : "Año"}
          </label>

          <select
            id="ig-periodo"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            disabled={periodosDisponibles.length === 0}
          >
            {periodosDisponibles.map((item) => (
              <option key={item} value={item}>
                {formatearPeriodo(item, rango)}
              </option>
            ))}
          </select>
        </div>

        <div className="ig-filtro">
          <label htmlFor="ig-banco">Banco</label>

          <select
            id="ig-banco"
            value={bancoId}
            onChange={(e) => setBancoId(e.target.value)}
          >
            <option value="">Todos</option>

            {bancos.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="ig-filtro">
          <label htmlFor="ig-categoria">Categoría</label>

          <select
            id="ig-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          >
            <option value="">Todas</option>

            <optgroup label="Ingresos">
              {categorias
                .filter((categoria) => categoria.tipo === "ingreso")
                .map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                  </option>
                ))}
            </optgroup>

            <optgroup label="Gastos">
              {categorias
                .filter((categoria) => categoria.tipo === "gasto")
                .map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                  </option>
                ))}
            </optgroup>
          </select>
        </div>
      </div>
      {error && (
        <div className="ig-error" role="alert">
          {error}
        </div>
      )}

      {periodosDisponibles.length === 0 ? (
        <div className="ig-vacio">
          <h2>No hay datos para analizar</h2>
          <p>
            Cuando registres ingresos o gastos, podrás consultar aquí su
            evolución y distribución.
          </p>
        </div>
      ) : cargandoAnalisis ? (
        <p className="ig-estado">Actualizando análisis...</p>
      ) : analisis ? (
        <>
          <div className="ig-periodo-titulo">
            <h2>{formatearPeriodo(periodo, rango)}</h2>

            <div className="ig-periodo-filtros">
              {bancoId && (
                <span>
                  {
                    bancos.find((banco) => String(banco.id) === String(bancoId))
                      ?.nombre
                  }
                </span>
              )}

              {categoriaSeleccionada && (
                <span>{categoriaSeleccionada.nombre}</span>
              )}
            </div>
          </div>

          <div className="ig-indicadores">
            <Indicador
              titulo="Ingresos"
              importe={analisis.ingresos}
              variacion={analisis.variaciones.ingresos}
              tipo="ingreso"
            />

            <Indicador
              titulo="Gastos"
              importe={analisis.gastos}
              variacion={analisis.variaciones.gastos}
              tipo="gasto"
            />

            <Indicador
              titulo="Balance"
              importe={analisis.balance}
              variacion={analisis.variaciones.balance}
              tipo="balance"
            />
          </div>

          <section className="ig-resumen-adicional">
            <article className="ig-resumen-dato">
              <span>Media diaria de ingresos</span>
              <strong>
                {formatoImporte.format(analisis.mediaDiariaIngresos)}
              </strong>
            </article>

            <article className="ig-resumen-dato">
              <span>Media diaria de gastos</span>
              <strong>
                {formatoImporte.format(analisis.mediaDiariaGastos)}
              </strong>
            </article>

            <article className="ig-resumen-dato">
              <span>Tasa de ahorro</span>
              <strong>
                {analisis.tasaAhorro === null
                  ? "—"
                  : `${formatoPorcentaje.format(analisis.tasaAhorro)} %`}
              </strong>
            </article>
          </section>

          <div className="ig-desgloses">
            {categoriaSeleccionada?.tipo !== "gasto" && (
              <DesgloseCategorias
                titulo="Ingresos por categoría"
                categorias={analisis.categoriasIngresos}
                total={analisis.ingresos}
                tipo="ingreso"
              />
            )}

            {categoriaSeleccionada?.tipo !== "ingreso" && (
              <DesgloseCategorias
                titulo="Gastos por categoría"
                categorias={analisis.categoriasGastos}
                total={analisis.gastos}
                tipo="gasto"
              />
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}
