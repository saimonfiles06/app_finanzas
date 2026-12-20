import { useMemo, useState } from "react";
import "./TraspasoFormulario.css";

const obtenerFechaActual = () => {
  const fecha = new Date();
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
};

const formatoImporte = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

export default function TraspasoFormulario({
  bancos = [],
  traspaso = null,
  onGuardar,
  onCancelar,
}) {
  const editando = Boolean(traspaso);

  const [bancoOrigenId, setBancoOrigenId] = useState(
    traspaso ? String(traspaso.banco_origen_id) : "",
  );
  const [bancoDestinoId, setBancoDestinoId] = useState(
    traspaso ? String(traspaso.banco_destino_id) : "",
  );
  const [importe, setImporte] = useState(
    traspaso ? String(traspaso.importe) : "",
  );
  const [fecha, setFecha] = useState(traspaso?.fecha || obtenerFechaActual());
  const [descripcion, setDescripcion] = useState(traspaso?.descripcion || "");

  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const bancosOrigen = useMemo(
    () => bancos.filter((banco) => banco.permite_gastos && !banco.eliminado),
    [bancos],
  );

  const bancosDestino = useMemo(
    () =>
      bancos.filter(
        (banco) =>
          banco.permite_ingresos &&
          !banco.eliminado &&
          String(banco.id) !== bancoOrigenId,
      ),
    [bancos, bancoOrigenId],
  );

  const bancoOrigen = bancos.find(
    (banco) => String(banco.id) === bancoOrigenId,
  );

  const saldoDisponible = bancoOrigen
    ? Number(bancoOrigen.saldo_actual ?? bancoOrigen.saldo_inicial)
    : 0;

  const importeNumerico = Number(importe);

  const importeValido =
    importe.trim() !== "" &&
    Number.isFinite(importeNumerico) &&
    importeNumerico > 0 &&
    Math.abs(importeNumerico * 100 - Math.round(importeNumerico * 100)) <
      0.0000001;

  // Al editar, se suma el importe original al saldo disponible
  // si se mantiene el mismo banco de origen.
  const saldoDisponibleParaOperacion =
    editando && Number(traspaso.banco_origen_id) === Number(bancoOrigenId)
      ? saldoDisponible + Number(traspaso.importe)
      : saldoDisponible;

  const saldoInsuficiente =
    importeValido && importeNumerico > saldoDisponibleParaOperacion;

  // Al cambiar el banco de origen, se limpia el destino si ya no es válido.
  function cambiarBancoOrigen(nuevoId) {
    setBancoOrigenId(nuevoId);

    if (bancoDestinoId && bancoDestinoId === nuevoId) {
      setBancoDestinoId("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!bancoOrigenId || !bancoDestinoId) {
      setError("Selecciona los bancos de origen y destino.");
      return;
    }

    if (bancoOrigenId === bancoDestinoId) {
      setError("Los bancos deben ser diferentes.");
      return;
    }

    if (!importeValido) {
      setError("Introduce un importe válido con un máximo de dos decimales.");
      return;
    }

    if (saldoInsuficiente) {
      setError("No tienes saldo suficiente en el banco de origen.");
      return;
    }

    if (!fecha) {
      setError("Selecciona la fecha del traspaso.");
      return;
    }

    if (descripcion.trim().length > 250) {
      setError("La descripción no puede superar los 250 caracteres.");
      return;
    }

    const datos = {
      banco_origen_id: Number(bancoOrigenId),
      banco_destino_id: Number(bancoDestinoId),
      importe: importeNumerico,
      fecha,
      descripcion: descripcion.trim(),
    };

    try {
      setGuardando(true);
      await onGuardar(datos);
    } catch (err) {
      setError(err.message || "No se ha podido guardar el traspaso.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="traspaso-formulario" onSubmit={handleSubmit}>
      <div className="traspaso-formulario-descripcion">
        {editando
          ? "Modifica los datos del traspaso. Los saldos de ambos bancos se actualizarán automáticamente."
          : "Transfiere dinero entre dos de tus bancos. El importe se descontará del banco de origen y se añadirá al banco de destino."}
      </div>

      <div className="traspaso-formulario-campos">
        <div className="traspaso-campo">
          <label htmlFor="traspaso-origen">Banco de origen</label>

          <select
            id="traspaso-origen"
            value={bancoOrigenId}
            onChange={(e) => cambiarBancoOrigen(e.target.value)}
            required
          >
            <option value="">Selecciona el banco de origen</option>

            {bancosOrigen.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombre}
              </option>
            ))}
          </select>

          {bancoOrigen && (
            <span className="traspaso-saldo">
              Saldo disponible:{" "}
              {formatoImporte.format(saldoDisponibleParaOperacion)}
            </span>
          )}

          {bancosOrigen.length === 0 && (
            <span className="traspaso-ayuda">
              No tienes bancos que permitan realizar traspasos de salida.
            </span>
          )}
        </div>

        <div className="traspaso-campo">
          <label htmlFor="traspaso-destino">Banco de destino</label>

          <select
            id="traspaso-destino"
            value={bancoDestinoId}
            onChange={(e) => setBancoDestinoId(e.target.value)}
            disabled={!bancoOrigenId || bancosDestino.length === 0}
            required
          >
            <option value="">Selecciona el banco de destino</option>

            {bancosDestino.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.nombre}
              </option>
            ))}
          </select>

          {bancoOrigenId && bancosDestino.length === 0 && (
            <span className="traspaso-ayuda">
              No hay otros bancos disponibles para recibir el traspaso.
            </span>
          )}
        </div>

        <div className="traspaso-campo">
          <label htmlFor="traspaso-importe">Importe (€)</label>

          <input
            id="traspaso-importe"
            type="number"
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
            min="0.01"
            step="0.01"
            placeholder="0,00"
            required
          />

          {saldoInsuficiente && (
            <span className="traspaso-error-campo">
              El importe supera el saldo disponible.
            </span>
          )}
        </div>

        <div className="traspaso-campo">
          <label htmlFor="traspaso-fecha">Fecha</label>

          <input
            id="traspaso-fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            required
          />
        </div>

        <div className="traspaso-campo traspaso-campo-completo">
          <label htmlFor="traspaso-descripcion">Descripción (opcional)</label>

          <input
            id="traspaso-descripcion"
            type="text"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Ej. Transferencia a cuenta de ahorro"
            maxLength={250}
          />
        </div>
      </div>

      {error && (
        <p className="traspaso-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="traspaso-formulario-acciones">
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>

        <button
          type="submit"
          disabled={
            guardando ||
            !bancosOrigen.length ||
            !bancosDestino.length ||
            saldoInsuficiente
          }
        >
          {guardando
            ? "Guardando..."
            : editando
              ? "Guardar cambios"
              : "Realizar traspaso"}
        </button>
      </div>
    </form>
  );
}
