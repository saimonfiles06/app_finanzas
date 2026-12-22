import { useEffect, useState } from "react";

import {
  listarPeriodosResumen,
  obtenerResumen,
} from "../../services/resumenService";
import RegistroModal from "../../components/historial/RegistroModal";
import ResumenGraficos from "../../components/resumen/ResumenGraficos";

import "./Resumen.css";

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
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

function Indicador({ titulo, importe, tipo }) {
  return (
    <article className={`resumen-indicador resumen-indicador-${tipo}`}>
      <span className="resumen-indicador-titulo">{titulo}</span>

      <strong className="resumen-indicador-importe">
        {formatoImporte.format(importe)}
      </strong>
    </article>
  );
}

export default function Resumen() {
  const [rango, setRango] = useState("mensual");

  const [periodos, setPeriodos] = useState({
    meses: [],
    anios: [],
  });

  const [periodo, setPeriodo] = useState("");
  const [resumenCargado, setResumen] = useState(null);

  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoResumen, setCargandoResumen] = useState(false);

  const [error, setError] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  // Sube cada vez que se crea un registro, para volver a consultar el resumen.
  const [version, setVersion] = useState(0);
  // Cargar los periodos disponibles.
  useEffect(() => {
    let activo = true;

    async function cargarPeriodos() {
      try {
        setCargandoInicial(true);
        setError("");

        const datos = await listarPeriodosResumen();

        if (!activo) return;

        setPeriodos(datos);

        const fechaActual = new Date();

        const mesActual = [
          fechaActual.getFullYear(),
          String(fechaActual.getMonth() + 1).padStart(2, "0"),
        ].join("-");

        const periodoInicial = datos.meses.includes(mesActual)
          ? mesActual
          : datos.meses[0] || "";

        setPeriodo(periodoInicial);
      } catch (err) {
        if (activo) {
          setError(err.message || "No se han podido cargar los periodos.");
        }
      } finally {
        if (activo) setCargandoInicial(false);
      }
    }

    cargarPeriodos();

    return () => {
      activo = false;
    };
  }, []);

  // Consultar los datos al cambiar el rango o el periodo.
  useEffect(() => {
    if (!periodo) return;

    let activo = true;

    async function cargarResumen() {
      try {
        setCargandoResumen(true);
        setError("");

        const resultado = await obtenerResumen({
          rango,
          periodo,
        });

        if (activo) {
          setResumen(resultado);
        }
      } catch (err) {
        if (activo) {
          setResumen(null);
          setError(err.message || "No se ha podido obtener el resumen.");
        }
      } finally {
        if (activo) setCargandoResumen(false);
      }
    }

    cargarResumen();

    return () => {
      activo = false;
    };
  }, [rango, periodo, version]);
  // Sin periodo seleccionado no se muestra ningún resumen.
  const resumen = periodo ? resumenCargado : null;
  const periodosDisponibles =
    rango === "mensual" ? periodos.meses : periodos.anios;
  // Tras crear un registro se actualizan los periodos y los datos.
  async function alGuardarRegistro() {
    setMostrarFormulario(false);

    try {
      setPeriodos(await listarPeriodosResumen());
    } catch (err) {
      setError(err.message || "No se han podido actualizar los periodos.");
    }

    setVersion((actual) => actual + 1);
  }
  function cambiarRango(nuevoRango) {
    setRango(nuevoRango);

    const nuevosPeriodos =
      nuevoRango === "mensual" ? periodos.meses : periodos.anios;

    setPeriodo(nuevosPeriodos[0] || "");
  }

  if (cargandoInicial) {
    return (
      <section className="resumen">
        <p className="resumen-estado">Cargando resumen financiero...</p>
      </section>
    );
  }

  return (
    <section className="resumen">
      <header className="resumen-cabecera">
        <p>
          Consulta la situación general de tus finanzas, tus operaciones y la
          evolución de tu patrimonio.
        </p>
      </header>

      {/* Filtros y acciones */}
      <div className="resumen-barra">
        <div className="resumen-filtros">
          <div className="resumen-filtro">
            <label htmlFor="resumen-rango">Periodo</label>

            <select
              id="resumen-rango"
              value={rango}
              onChange={(e) => cambiarRango(e.target.value)}
            >
              <option value="mensual">Mensual</option>
              <option value="anual">Anual</option>
            </select>
          </div>

          <div className="resumen-filtro">
            <label htmlFor="resumen-periodo">
              {rango === "mensual" ? "Mes" : "Año"}
            </label>

            <select
              id="resumen-periodo"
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
        </div>

        <button
          type="button"
          className="resumen-boton-nuevo"
          onClick={() => setMostrarFormulario(true)}
        >
          + Nuevo registro
        </button>
      </div>

      {error && (
        <div className="resumen-error" role="alert">
          {error}
        </div>
      )}

      {cargandoResumen ? (
        <p className="resumen-estado">Actualizando resumen financiero...</p>
      ) : resumen ? (
        <>
          {/* Operaciones del periodo */}
          <section className="resumen-seccion">
            <div className="resumen-seccion-cabecera">
              <h2>Operaciones del periodo</h2>

              <span>{formatearPeriodo(periodo, rango)}</span>
            </div>

            <div className="resumen-indicadores">
              <Indicador
                titulo="Ingresos"
                importe={resumen.operaciones.ingresos}
                tipo="ingreso"
              />

              <Indicador
                titulo="Gastos"
                importe={resumen.operaciones.gastos}
                tipo="gasto"
              />

              <Indicador
                titulo="Balance"
                importe={resumen.operaciones.balance}
                tipo="balance"
              />
            </div>
          </section>

          {/* Patrimonio actual */}
          <section className="resumen-seccion">
            <div className="resumen-seccion-cabecera">
              <h2>Patrimonio actual</h2>
            </div>

            <div className="resumen-indicadores resumen-indicadores-patrimonio">
              <Indicador
                titulo="Patrimonio total"
                importe={resumen.patrimonio.total}
                tipo="patrimonio"
              />

              <Indicador
                titulo="Saldo en bancos"
                importe={resumen.patrimonio.bancos}
                tipo="bancos"
              />

              <Indicador
                titulo="Ahorro en objetivos"
                importe={resumen.patrimonio.ahorro}
                tipo="ahorro"
              />

              <Indicador
                titulo="Capital invertido"
                importe={resumen.patrimonio.inversiones}
                tipo="inversion"
              />
            </div>
          </section>

          {/* Gráficos de evolución */}
          <ResumenGraficos
            datos={resumen.evolucion}
            categorias={resumen.categorias}
            etiquetaPeriodo={formatearPeriodo(periodo, rango)}
          />
        </>
      ) : null}

      {mostrarFormulario && (
        <RegistroModal
          onGuardado={alGuardarRegistro}
          onCerrar={() => setMostrarFormulario(false)}
        />
      )}
    </section>
  );
}
