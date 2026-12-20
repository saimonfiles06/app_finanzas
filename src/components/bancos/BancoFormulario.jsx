import { useState } from "react";
import { obtenerFechaActual } from "../../utils/fechas";
import "./BancoFormulario.css";
// Valores del formulario según se cree o se edite un banco.
function valoresIniciales(banco) {
  return {
    nombre: banco ? banco.nombre : "",
    saldoInicial: banco ? String(banco.saldo_inicial) : "0",
    fechaInicial: banco ? banco.fecha_inicial : obtenerFechaActual(),
    permiteIngresos: banco ? banco.permite_ingresos : true,
    permiteGastos: banco ? banco.permite_gastos : true,
  };
}
export default function BancoFormulario({
  banco = null,
  onGuardar,
  onCancelar,
}) {
  const inicial = valoresIniciales(banco)

  const [nombre, setNombre] = useState(inicial.nombre)
  const [saldoInicial, setSaldoInicial] = useState(inicial.saldoInicial)
  const [fechaInicial, setFechaInicial] = useState(inicial.fechaInicial)
  const [permiteIngresos, setPermiteIngresos] = useState(inicial.permiteIngresos)
  const [permiteGastos, setPermiteGastos] = useState(inicial.permiteGastos)
  const [bancoAnterior, setBancoAnterior] = useState(banco)

  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Si cambia el banco que se edita, se cargan sus datos.
  if (banco !== bancoAnterior) {
    const valores = valoresIniciales(banco)

    setBancoAnterior(banco)
    setNombre(valores.nombre)
    setSaldoInicial(valores.saldoInicial)
    setFechaInicial(valores.fechaInicial)
    setPermiteIngresos(valores.permiteIngresos)
    setPermiteGastos(valores.permiteGastos)
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!nombre.trim()) {
      setError("El nombre del banco es obligatorio.");
      return;
    }

    if (
      saldoInicial.trim() === "" ||
      !Number.isFinite(Number(saldoInicial)) ||
      Number(saldoInicial) < 0
    ) {
      setError("Introduce un saldo inicial válido.");
      return;
    }

    if (!fechaInicial) {
      setError("Selecciona una fecha inicial.");
      return;
    }

    if (!permiteIngresos && !permiteGastos) {
      setError("Debes seleccionar al menos un tipo de operación permitido.");
      return;
    }

    const datos = {
      nombre: nombre.trim(),
      saldo_inicial: Number(saldoInicial),
      fecha_inicial: fechaInicial,
      permite_ingresos: permiteIngresos,
      permite_gastos: permiteGastos,
    };

    try {
      setGuardando(true);
      await onGuardar(datos);
    } catch (err) {
      setError(err.message || "No se ha podido guardar el banco.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="banco-formulario" onSubmit={handleSubmit}>
      <div className="campo-formulario">
        <label htmlFor="banco-nombre">Nombre del banco</label>
        <input
          id="banco-nombre"
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Ej. Banco Santander"
          maxLength={100}
          required
        />
      </div>

      <div className="campo-formulario">
        <label htmlFor="banco-saldo">Saldo inicial (€)</label>
        <input
          id="banco-saldo"
          type="number"
          value={saldoInicial}
          onChange={(e) => setSaldoInicial(e.target.value)}
          min="0"
          step="0.01"
          required
        />
      </div>

      <div className="campo-formulario">
        <label htmlFor="banco-fecha">Fecha del saldo inicial</label>
        <input
          id="banco-fecha"
          type="date"
          value={fechaInicial}
          onChange={(e) => setFechaInicial(e.target.value)}
          required
        />
      </div>

      <fieldset className="banco-permisos">
        <legend>Operaciones permitidas</legend>

        <label>
          <input
            type="checkbox"
            checked={permiteIngresos}
            onChange={(e) => setPermiteIngresos(e.target.checked)}
          />
          Permitir ingresos
        </label>

        <label>
          <input
            type="checkbox"
            checked={permiteGastos}
            onChange={(e) => setPermiteGastos(e.target.checked)}
          />
          Permitir gastos
        </label>
      </fieldset>

      {error && (
        <p className="banco-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="banco-formulario-acciones">
        <button type="button" onClick={onCancelar} disabled={guardando}>
          Cancelar
        </button>

        <button type="submit" disabled={guardando}>
          {guardando
            ? "Guardando..."
            : banco
              ? "Guardar cambios"
              : "Crear banco"}
        </button>
      </div>
    </form>
  );
}
