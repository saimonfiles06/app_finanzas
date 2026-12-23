import { useEffect, useMemo, useState } from "react";
import {
  listarMovimientos,
  eliminarRegistro,
} from "../../services/registrosService";
import RegistroModal from "../../components/historial/RegistroModal";
import "./Historial.css";

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

const ETIQUETAS_TIPO = {
  ingreso: "Ingreso",
  gasto: "Gasto",
  ahorro: "Ahorro",
  inversion: "Inversión",
  traspaso: "Traspaso",
  ajuste: "Ajuste",
};

const SECCION_DE_GESTION = {
  ahorro: "Objetivos",
  inversion: "Inversiones",
  traspaso: "Bancos",
  ajuste: "Bancos",
};

const COLUMNAS = [
  { clave: "fecha", titulo: "Fecha", direccion: "desc" },
  { clave: "concepto", titulo: "Concepto", direccion: "asc" },
  { clave: "categoria", titulo: "Categoría", direccion: "asc" },
  { clave: "banco", titulo: "Banco", direccion: "asc" },
  { clave: "tipo", titulo: "Tipo", direccion: "asc" },
  { clave: "efecto", titulo: "Importe", direccion: "desc" },
];

function formatearFecha(fecha) {
  if (!fecha) return "—";

  const [anio, mes, dia] = fecha.split("-");
  return `${dia}/${mes}/${anio}`;
}

function formatearPeriodo(periodo, rango) {
  if (rango === "anual") return periodo;

  const [anio, mes] = periodo.split("-").map(Number);

  return new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(anio, mes - 1, 1)));
}

function comparar(a, b, clave) {
  if (typeof a[clave] === "number") return a[clave] - b[clave];

  return String(a[clave] || "").localeCompare(String(b[clave] || ""), "es", {
    sensitivity: "base",
  });
}

export default function Historial() {
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [recarga, setRecarga] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [registroEditando, setRegistroEditando] = useState(null);
  const [registroPendienteEliminar, setRegistroPendienteEliminar] =
    useState(null);
  const [registroEliminando, setRegistroEliminando] = useState(null);

  const [rango, setRango] = useState("todo");
  const [periodo, setPeriodo] = useState("");
  const [bancoId, setBancoId] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [orden, setOrden] = useState({ clave: "fecha", direccion: "desc" });

  // Cargar todos los movimientos.
  useEffect(() => {
    let activa = true;

    async function cargar() {
      try {
        setCargando(true);

        const datos = await listarMovimientos();

        if (activa) {
          setMovimientos(datos);
          setError("");
        }
      } catch (err) {
        if (activa) {
          setError(err.message || "No se ha podido cargar el historial.");
        }
      } finally {
        if (activa) setCargando(false);
      }
    }

    cargar();

    return () => {
      activa = false;
    };
  }, [recarga]);

  const periodos = useMemo(() => {
    if (rango === "todo") return [];

    const longitud = rango === "anual" ? 4 : 7;

    return [...new Set(movimientos.map((m) => m.fecha.slice(0, longitud)))]
      .sort()
      .reverse();
  }, [movimientos, rango]);

  const bancos = useMemo(() => {
    const mapa = new Map();

    movimientos.forEach((m) => {
      if (m.banco_id && m.origen !== "traspaso") mapa.set(m.banco_id, m.banco);
    });

    return [...mapa].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [movimientos]);

  const categorias = useMemo(() => {
    const mapa = new Map();

    movimientos.forEach((m) => {
      if (m.categoria_id) mapa.set(m.categoria_id, m.categoria);
    });

    return [...mapa].sort((a, b) => a[1].localeCompare(b[1], "es"));
  }, [movimientos]);

  const visibles = useMemo(() => {
    const longitud = rango === "anual" ? 4 : 7;

    const filtrados = movimientos.filter((m) => {
      if (
        rango !== "todo" &&
        periodo &&
        m.fecha.slice(0, longitud) !== periodo
      ) {
        return false;
      }

      if (bancoId && String(m.banco_id) !== bancoId) return false;
      if (tipoFiltro && m.tipo !== tipoFiltro) return false;
      if (categoriaId && String(m.categoria_id) !== categoriaId) return false;

      return true;
    });

    const signo = orden.direccion === "asc" ? 1 : -1;

    return filtrados.sort((a, b) => {
      const resultado = comparar(a, b, orden.clave) * signo;

      return resultado || b.fecha.localeCompare(a.fecha);
    });
  }, [movimientos, rango, periodo, bancoId, tipoFiltro, categoriaId, orden]);

  const hayFiltros = rango !== "todo" || bancoId || tipoFiltro || categoriaId;

  function cambiarRango(nuevoRango) {
    setRango(nuevoRango);
    setPeriodo("");
  }

  function limpiarFiltros() {
    cambiarRango("todo");
    setBancoId("");
    setTipoFiltro("");
    setCategoriaId("");
  }

  // Ordenar al pulsar la cabecera; una segunda pulsación invierte el orden.
  function ordenarPor(columna) {
    setOrden((actual) =>
      actual.clave === columna.clave
        ? {
            clave: columna.clave,
            direccion: actual.direccion === "asc" ? "desc" : "asc",
          }
        : { clave: columna.clave, direccion: columna.direccion },
    );
  }

  function abrirNuevoRegistro() {
    setRegistroEditando(null);
    setMostrarFormulario(true);
    setError("");
  }

  function abrirEdicion(movimiento) {
    setRegistroEditando(movimiento);
    setMostrarFormulario(true);
    setError("");
  }

  function cerrarFormulario() {
    setMostrarFormulario(false);
    setRegistroEditando(null);
  }

  function alGuardar() {
    cerrarFormulario();
    setRecarga((n) => n + 1);
  }

  function solicitarEliminacion(registro) {
    setRegistroPendienteEliminar(registro);
    setError("");
  }

  function cancelarEliminacion() {
    if (registroEliminando !== null) return;

    setRegistroPendienteEliminar(null);
  }

  async function handleEliminar() {
    if (!registroPendienteEliminar || registroEliminando !== null) return;

    const registro = registroPendienteEliminar;

    try {
      setError("");
      setRegistroEliminando(registro.id);

      await eliminarRegistro(registro.id);

      setMovimientos((actuales) =>
        actuales.filter((item) => item.clave !== registro.clave),
      );
    } catch (err) {
      setError(err.message || "No se ha podido eliminar el registro.");
    } finally {
      setRegistroPendienteEliminar(null);
      setRegistroEliminando(null);
    }
  }

  return (
    <section className="historial">
      <header className="historial-cabecera">
        <p>Consulta todos tus movimientos y gestiona tus ingresos y gastos.</p>

        <button
          type="button"
          className="historial-boton-nuevo"
          onClick={abrirNuevoRegistro}
        >
          + Nuevo registro
        </button>
      </header>

      {error && (
        <div className="historial-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p className="historial-estado">Cargando historial...</p>
      ) : movimientos.length === 0 ? (
        <div className="historial-vacio">
          <h2>No hay movimientos todavía</h2>
          <p>Cuando añadas movimientos, aparecerán aquí.</p>
        </div>
      ) : (
        <>
          <div className="historial-filtros">
            <label>
              Periodo
              <select
                value={rango}
                onChange={(e) => cambiarRango(e.target.value)}
              >
                <option value="todo">Todo</option>
                <option value="mensual">Mensual</option>
                <option value="anual">Anual</option>
              </select>
            </label>

            {rango !== "todo" && (
              <label>
                {rango === "anual" ? "Año" : "Mes"}
                <select
                  value={periodo}
                  onChange={(e) => setPeriodo(e.target.value)}
                >
                  <option value="">Todos</option>
                  {periodos.map((item) => (
                    <option key={item} value={item}>
                      {formatearPeriodo(item, rango)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Banco
              <select
                value={bancoId}
                onChange={(e) => setBancoId(e.target.value)}
              >
                <option value="">Todos</option>
                {bancos.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipo
              <select
                value={tipoFiltro}
                onChange={(e) => setTipoFiltro(e.target.value)}
              >
                <option value="">Todos</option>
                {Object.entries(ETIQUETAS_TIPO).map(([valor, etiqueta]) => (
                  <option key={valor} value={valor}>
                    {etiqueta}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Categoría
              <select
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
              >
                <option value="">Todas</option>
                {categorias.map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>

            <span className="historial-contador">
              {visibles.length} de {movimientos.length} movimientos
            </span>

            {hayFiltros && (
              <button
                type="button"
                className="historial-limpiar"
                onClick={limpiarFiltros}
              >
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="historial-tabla-contenedor">
            <table className="historial-tabla">
              <thead>
                <tr>
                  {COLUMNAS.map((columna) => (
                    <th
                      key={columna.clave}
                      aria-sort={
                        orden.clave === columna.clave
                          ? orden.direccion === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        className="historial-orden"
                        onClick={() => ordenarPor(columna)}
                      >
                        {columna.titulo}
                        {orden.clave === columna.clave &&
                          (orden.direccion === "asc" ? " ▲" : " ▼")}
                      </button>
                    </th>
                  ))}
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {visibles.length === 0 && (
                  <tr>
                    <td colSpan={7}>No hay movimientos con estos filtros.</td>
                  </tr>
                )}

                {visibles.map((m) => (
                  <tr key={m.clave}>
                    <td>{formatearFecha(m.fecha)}</td>
                    <td>{m.concepto}</td>
                    <td>{m.categoria || "—"}</td>
                    <td>{m.banco || "—"}</td>
                    <td>
                      <span
                        className={`historial-tipo historial-tipo-${m.tipo}`}
                      >
                        {ETIQUETAS_TIPO[m.tipo] || m.tipo}
                      </span>
                    </td>
                    <td
                      className={`historial-importe ${
                        m.efecto > 0
                          ? "historial-importe-ingreso"
                          : m.efecto < 0
                            ? "historial-importe-gasto"
                            : ""
                      }`}
                    >
                      {m.efecto > 0 ? "+" : m.efecto < 0 ? "−" : ""}
                      {formatoImporte.format(
                        Math.abs(m.efecto === 0 ? m.importe : m.efecto),
                      )}
                    </td>
                    <td>
                      {m.origen === "registro" ? (
                        <div className="historial-acciones">
                          <button
                            type="button"
                            className="historial-boton-editar"
                            onClick={() => abrirEdicion(m)}
                            disabled={registroEliminando !== null}
                            aria-label={`Editar registro ${m.id}`}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="historial-boton-eliminar"
                            onClick={() => solicitarEliminacion(m)}
                            disabled={registroEliminando !== null}
                            aria-label={`Eliminar registro ${m.id}`}
                          >
                            Eliminar
                          </button>
                        </div>
                      ) : (
                        <span className="historial-gestion">
                          Se gestiona en {SECCION_DE_GESTION[m.origen]}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mostrarFormulario && (
        <RegistroModal
          registro={registroEditando}
          onGuardado={alGuardar}
          onCerrar={cerrarFormulario}
        />
      )}

      {/* Modal de confirmación de eliminación */}
      {registroPendienteEliminar && (
        <div
          className="historial-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              cancelarEliminacion();
            }
          }}
        >
          <div
            className="historial-modal historial-modal-confirmacion"
            role="dialog"
            aria-modal="true"
            aria-labelledby="historial-confirmacion-titulo"
          >
            <div className="historial-modal-cabecera">
              <h2 id="historial-confirmacion-titulo">Eliminar registro</h2>

              <button
                type="button"
                className="historial-modal-cerrar"
                onClick={cancelarEliminacion}
                disabled={registroEliminando !== null}
                aria-label="Cerrar confirmación"
              >
                ×
              </button>
            </div>

            <p className="historial-confirmacion-texto">
              ¿Estás seguro de que quieres eliminar este registro?
            </p>

            <div className="historial-confirmacion-detalle">
              <strong>{registroPendienteEliminar.concepto}</strong>

              <span>
                {ETIQUETAS_TIPO[registroPendienteEliminar.tipo]}
                {" · "}
                {formatoImporte.format(
                  Number(registroPendienteEliminar.importe),
                )}
              </span>
            </div>

            <p className="historial-confirmacion-aviso">
              Esta acción no se puede deshacer.
            </p>

            <div className="historial-confirmacion-acciones">
              <button
                type="button"
                className="historial-boton-cancelar"
                disabled={registroEliminando !== null}
                onClick={cancelarEliminacion}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="historial-boton-eliminar"
                disabled={registroEliminando !== null}
                onClick={handleEliminar}
              >
                {registroEliminando !== null
                  ? "Eliminando..."
                  : "Eliminar registro"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
