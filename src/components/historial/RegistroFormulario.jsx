import { useEffect, useMemo, useState } from "react";
import { listarBancos } from "../../services/bancosService";
import { listarCategorias } from "../../services/categoriasService";
import "./RegistroFormulario.css";
import { obtenerFechaActual } from "../../utils/fechas";

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

function aCentimos(importe) {
  return Math.round(Number(importe || 0) * 100);
}

export default function RegistroFormulario({
  registro = null,
  onGuardar,
  onCancelar,
}) {
  const modoEdicion = Boolean(registro);

  const [tipo, setTipo] = useState(registro ? registro.tipo : 'gasto')
  const [bancoId, setBancoId] = useState(
    registro ? String(registro.banco_id) : ''
  )
  const [categoriaId, setCategoriaId] = useState(
    registro ? String(registro.categoria_id) : ''
  )
  const [importe, setImporte] = useState(
    registro ? String(registro.importe) : ''
  )
  const [fecha, setFecha] = useState(
    registro ? registro.fecha : obtenerFechaActual()
  )
  const [descripcion, setDescripcion] = useState(
    registro ? registro.descripcion || '' : ''
  )
  const [registroAnterior, setRegistroAnterior] = useState(registro)
  const [bancos, setBancos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let activa = true;

    async function cargarDatos() {
      try {
        setCargando(true);
        setError("");

        const [datosBancos, datosCategorias] = await Promise.all([
          listarBancos(),
          listarCategorias(),
        ]);

        if (activa) {
          setBancos(datosBancos);
          setCategorias(datosCategorias);
        }
      } catch (err) {
        if (activa) {
          setError(err.message || "No se han podido cargar los datos.");
        }
      } finally {
        if (activa) {
          setCargando(false);
        }
      }
    }

    cargarDatos();

    return () => {
      activa = false;
    };
  }, []);

  // Si cambia el registro que se edita, se cargan sus datos.
  if (registro !== registroAnterior) {
    setRegistroAnterior(registro)
    setTipo(registro ? registro.tipo : 'gasto')
    setBancoId(registro ? String(registro.banco_id) : '')
    setCategoriaId(registro ? String(registro.categoria_id) : '')
    setImporte(registro ? String(registro.importe) : '')
    setFecha(registro ? registro.fecha : obtenerFechaActual())
    setDescripcion(registro ? registro.descripcion || '' : '')
    setError('')
  }

  const categoriasFiltradas = useMemo(() => {
    return categorias.filter((categoria) => categoria.tipo === tipo);
  }, [categorias, tipo]);

  const bancosFiltrados = useMemo(() => {
    return bancos.filter((banco) =>
      tipo === "ingreso" ? banco.permite_ingresos : banco.permite_gastos,
    );
  }, [bancos, tipo]);

  const bancoSeleccionado = useMemo(() => {
    return bancos.find((banco) => String(banco.id) === String(bancoId)) || null;
  }, [bancos, bancoId]);

  // Calcular el saldo disponible teniendo en cuenta
  // el movimiento original cuando se está editando.
  const saldoDisponibleCentimos = useMemo(() => {
    if (!bancoSeleccionado) return 0;

    let saldo = aCentimos(bancoSeleccionado.saldo_actual);

    if (
      registro &&
      String(registro.banco_id) === String(bancoSeleccionado.id)
    ) {
      const movimientoAnterior = aCentimos(registro.importe);

      const importeAnteriorFirmado =
        registro.tipo === "ingreso" ? movimientoAnterior : -movimientoAnterior;

      saldo -= importeAnteriorFirmado;
    }

    return saldo;
  }, [bancoSeleccionado, registro]);

  const importeCentimos = aCentimos(importe);

  const saldoInsuficiente =
    tipo === "gasto" &&
    importe.trim() !== "" &&
    Number.isFinite(Number(importe)) &&
    Number(importe) > 0 &&
    importeCentimos > saldoDisponibleCentimos;

  function handleCambiarTipo(nuevoTipo) {
    setTipo(nuevoTipo);
    setBancoId("");
    setCategoriaId("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!bancoId) {
      setError("Selecciona un banco.");
      return;
    }

    if (!categoriaId) {
      setError("Selecciona una categoría.");
      return;
    }

    if (
      importe.trim() === "" ||
      !Number.isFinite(Number(importe)) ||
      Number(importe) <= 0
    ) {
      setError("Introduce un importe mayor que cero.");
      return;
    }

    if (!fecha) {
      setError("Selecciona una fecha.");
      return;
    }

    if (saldoInsuficiente) {
      setError(
        "El saldo disponible de la cuenta no es suficiente para realizar este gasto.",
      );
      return;
    }

    try {
      setGuardando(true);

      await onGuardar({
        banco_id: Number(bancoId),
        categoria_id: Number(categoriaId),
        tipo,
        importe: Number(importe),
        fecha,
        descripcion: descripcion.trim(),
      });
    } catch (err) {
      setError(err.message || "No se ha podido guardar el registro.");
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return (
      <p className="registro-formulario-estado">
        Cargando bancos y categorías...
      </p>
    );
  }

  return (
    <form className="registro-formulario" onSubmit={handleSubmit}>
      <div className="registro-formulario-campos">
        <div className="registro-formulario-campo">
          <label htmlFor="registro-tipo">Tipo de operación</label>

          <select
            id="registro-tipo"
            value={tipo}
            onChange={(e) => handleCambiarTipo(e.target.value)}
            disabled={guardando}
          >
            <option value="gasto">Gasto</option>
            <option value="ingreso">Ingreso</option>
          </select>
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-banco">Banco</label>

          <select
            id="registro-banco"
            value={bancoId}
            onChange={(e) => setBancoId(e.target.value)}
            disabled={guardando || bancosFiltrados.length === 0}
            required
          >
            <option value="">Selecciona un banco</option>

            {bancosFiltrados.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombre}
              </option>
            ))}
          </select>

          {bancosFiltrados.length === 0 && (
            <small>No tienes bancos que permitan esta operación.</small>
          )}
        </div>

        {bancoSeleccionado && (
          <div className="registro-formulario-saldo">
            <div>
              <span>
                {tipo === "gasto"
                  ? "Saldo disponible para gastar"
                  : "Saldo actual de la cuenta"}
              </span>

              <strong
                className={
                  tipo === "gasto" && saldoDisponibleCentimos < 0
                    ? "registro-formulario-saldo-negativo"
                    : ""
                }
              >
                {formatoImporte.format(saldoDisponibleCentimos / 100)}
              </strong>
            </div>

            <small>
              {tipo === "gasto"
                ? "El gasto no puede superar este importe."
                : "El ingreso se añadirá al saldo de esta cuenta."}
            </small>
          </div>
        )}

        <div className="registro-formulario-campo">
          <label htmlFor="registro-categoria">Categoría</label>

          <select
            id="registro-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            disabled={guardando || categoriasFiltradas.length === 0}
            required
          >
            <option value="">Selecciona una categoría</option>

            {categoriasFiltradas.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>

          {categoriasFiltradas.length === 0 && (
            <small>
              No tienes categorías de este tipo. Crea una en Categorías.
            </small>
          )}
        </div>

        <div className="registro-formulario-campo">
          <label htmlFor="registro-importe">Importe (€)</label>

          <input
            id="registro-importe"
            type="number"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            placeholder="0,00"
            min="0.01"
            step="0.01"
            required
            disabled={guardando}
          />
        </div>

        {saldoInsuficiente && (
          <div className="registro-formulario-aviso-saldo">
            <strong>Saldo insuficiente</strong>
            <span>
              El gasto supera el saldo disponible en{" "}
              {formatoImporte.format(
                (importeCentimos - saldoDisponibleCentimos) / 100,
              )}
              .
            </span>
          </div>
        )}

        <div className="registro-formulario-campo">
          <label htmlFor="registro-fecha">Fecha</label>

          <input
            id="registro-fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
            disabled={guardando}
          />
        </div>

        <div className="registro-formulario-campo registro-formulario-campo-completo">
          <label htmlFor="registro-descripcion">Descripción (opcional)</label>

          <textarea
            id="registro-descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Añade una descripción..."
            maxLength={500}
            rows={3}
            disabled={guardando}
          />
        </div>
      </div>

      {error && (
        <p className="registro-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="registro-formulario-acciones">
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>

        <button
          type="submit"
          disabled={
            guardando ||
            bancosFiltrados.length === 0 ||
            categoriasFiltradas.length === 0 ||
            saldoInsuficiente
          }
        >
          {guardando
            ? "Guardando..."
            : modoEdicion
              ? "Guardar cambios"
              : "Guardar registro"}
        </button>
      </div>
    </form>
  );
}
