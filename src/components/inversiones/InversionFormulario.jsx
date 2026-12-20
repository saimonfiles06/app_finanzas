import { useMemo, useState } from "react";
import "./InversionFormulario.css";

function obtenerFechaActual() {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

export default function InversionFormulario({
  inversion = null,
  bancos = [],
  onGuardar,
  onCancelar,
}) {
  const [bancoId, setBancoId] = useState(
    inversion ? String(inversion.banco_id) : "",
  );
  const [importe, setImporte] = useState(
    inversion ? String(inversion.importe) : "",
  );
  const [fecha, setFecha] = useState(
    inversion ? inversion.fecha : obtenerFechaActual(),
  );
  const [descripcion, setDescripcion] = useState(
    inversion ? inversion.descripcion || "" : "",
  );

  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [inversionAnterior, setInversionAnterior] = useState(inversion);

  const modoEdicion = Boolean(inversion);

  const bancosPermitidos = useMemo(
    () => bancos.filter((banco) => banco.permite_gastos && !banco.eliminado),
    [bancos],
  );

  // Si cambia la inversión que se edita, se cargan sus datos.
  if (inversion !== inversionAnterior) {
    setInversionAnterior(inversion);
    setBancoId(inversion ? String(inversion.banco_id) : "");
    setImporte(inversion ? String(inversion.importe) : "");
    setFecha(inversion ? inversion.fecha : obtenerFechaActual());
    setDescripcion(inversion ? inversion.descripcion || "" : "");
    setError("");
  }

  const bancoSeleccionado = bancosPermitidos.find(
    (banco) => String(banco.id) === bancoId,
  );

  const saldoDisponible = bancoSeleccionado
    ? Number(bancoSeleccionado.saldo_actual || 0) +
      (inversion && String(inversion.banco_id) === bancoId
        ? Number(inversion.importe)
        : 0)
    : 0;

  const importeValido =
    importe !== "" && Number.isFinite(Number(importe)) && Number(importe) > 0;

  const saldoInsuficiente =
    Boolean(bancoSeleccionado) &&
    importeValido &&
    Number(importe) > saldoDisponible;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!bancoId) {
      setError("Selecciona un banco de origen.");
      return;
    }

    if (!importeValido) {
      setError("Introduce un importe válido mayor que cero.");
      return;
    }

    if (saldoInsuficiente) {
      setError("El importe supera el saldo disponible del banco.");
      return;
    }

    if (!fecha) {
      setError("Selecciona la fecha de la inversión.");
      return;
    }

    try {
      setGuardando(true);

      await onGuardar({
        banco_id: Number(bancoId),
        importe: Number(importe),
        fecha,
        descripcion: descripcion.trim() || null,
      });
    } catch (err) {
      setError(err.message || "No se ha podido guardar la inversión.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="inversion-formulario" onSubmit={handleSubmit}>
      <div className="inversion-formulario-campo">
        <label htmlFor="inversion-banco">Banco de origen</label>

        <select
          id="inversion-banco"
          value={bancoId}
          onChange={(e) => setBancoId(e.target.value)}
          disabled={guardando}
          required
        >
          <option value="">Selecciona un banco</option>

          {bancosPermitidos.map((banco) => (
            <option key={banco.id} value={banco.id}>
              {banco.nombre}
            </option>
          ))}
        </select>

        {bancosPermitidos.length === 0 && (
          <small className="inversion-formulario-ayuda">
            No tienes bancos activos que permitan realizar gastos.
          </small>
        )}

        {bancoSeleccionado && (
          <div className="inversion-saldo-disponible">
            <span>Saldo disponible</span>
            <strong>{formatoImporte.format(saldoDisponible)}</strong>
          </div>
        )}
      </div>

      <div className="inversion-formulario-campo">
        <label htmlFor="inversion-importe">Importe de la inversión (€)</label>

        <input
          id="inversion-importe"
          type="number"
          min="0.01"
          step="0.01"
          value={importe}
          onChange={(e) => setImporte(e.target.value)}
          placeholder="Ej. 500"
          disabled={guardando}
          required
        />

        {saldoInsuficiente && (
          <small className="inversion-formulario-aviso">
            El importe supera el saldo disponible.
          </small>
        )}
      </div>

      <div className="inversion-formulario-campo">
        <label htmlFor="inversion-fecha">Fecha</label>

        <input
          id="inversion-fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          disabled={guardando}
          required
        />
      </div>

      <div className="inversion-formulario-campo">
        <label htmlFor="inversion-descripcion">Descripción (opcional)</label>

        <textarea
          id="inversion-descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          placeholder="Ej. Compra de acciones"
          rows="3"
          maxLength="250"
          disabled={guardando}
        />
      </div>

      {error && (
        <p className="inversion-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="inversion-formulario-acciones">
        <button
          type="button"
          className="inversion-formulario-cancelar"
          onClick={onCancelar}
          disabled={guardando}
        >
          Cancelar
        </button>

        <button
          type="submit"
          className="inversion-formulario-guardar"
          disabled={
            guardando || bancosPermitidos.length === 0 || saldoInsuficiente
          }
        >
          {guardando
            ? "Guardando..."
            : modoEdicion
              ? "Guardar cambios"
              : "Registrar inversión"}
        </button>
      </div>
    </form>
  );
}
