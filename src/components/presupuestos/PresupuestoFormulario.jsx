import { useMemo, useState } from "react";
import "./PresupuestoFormulario.css";

export default function PresupuestoFormulario({
  presupuesto = null,
  categorias = [],
  onGuardar,
  onCancelar,
}) {
  const [categoriaId, setCategoriaId] = useState(
    presupuesto ? String(presupuesto.categoria_id) : "",
  );
  const [limite, setLimite] = useState(
    presupuesto ? String(presupuesto.limite) : "",
  );
  const [periodo, setPeriodo] = useState(
    presupuesto ? presupuesto.periodo : "mensual",
  );
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [presupuestoAnterior, setPresupuestoAnterior] = useState(presupuesto);

  const modoEdicion = Boolean(presupuesto);

  const categoriasGasto = useMemo(
    () => categorias.filter((categoria) => categoria.tipo === "gasto"),
    [categorias],
  );

  // Si cambia el presupuesto que se edita, se cargan sus datos.
  if (presupuesto !== presupuestoAnterior) {
    setPresupuestoAnterior(presupuesto);
    setCategoriaId(presupuesto ? String(presupuesto.categoria_id) : "");
    setLimite(presupuesto ? String(presupuesto.limite) : "");
    setPeriodo(presupuesto ? presupuesto.periodo : "mensual");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!categoriaId) {
      setError("Selecciona una categoría de gasto.");
      return;
    }

    if (
      limite.trim() === "" ||
      !Number.isFinite(Number(limite)) ||
      Number(limite) <= 0
    ) {
      setError("Introduce un límite válido mayor que cero.");
      return;
    }

    if (!["mensual", "anual"].includes(periodo)) {
      setError("Selecciona un periodo válido.");
      return;
    }

    try {
      setGuardando(true);

      await onGuardar({
        categoria_id: Number(categoriaId),
        limite: Number(limite),
        periodo,
      });

      if (!modoEdicion) {
        setCategoriaId("");
        setLimite("");
        setPeriodo("mensual");
      }
    } catch (err) {
      setError(err.message || "No se ha podido guardar el presupuesto.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="presupuesto-formulario" onSubmit={handleSubmit}>
      <div className="presupuesto-formulario-cabecera">
        <h2>{modoEdicion ? "Editar presupuesto" : "Nuevo presupuesto"}</h2>
      </div>

      <div className="presupuesto-formulario-campos">
        <div className="presupuesto-formulario-campo">
          <label htmlFor="presupuesto-categoria">Categoría de gasto</label>

          <select
            id="presupuesto-categoria"
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
            disabled={guardando}
            required
          >
            <option value="">Selecciona una categoría</option>

            {categoriasGasto.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>

          {categoriasGasto.length === 0 && (
            <small className="presupuesto-formulario-ayuda">
              Primero debes crear alguna categoría de gasto.
            </small>
          )}
        </div>

        <div className="presupuesto-formulario-campo">
          <label htmlFor="presupuesto-limite">Límite del presupuesto (€)</label>

          <input
            id="presupuesto-limite"
            type="number"
            min="0.01"
            step="0.01"
            value={limite}
            onChange={(e) => setLimite(e.target.value)}
            placeholder="Ej. 300"
            disabled={guardando}
            required
          />
        </div>

        <div className="presupuesto-formulario-campo">
          <label htmlFor="presupuesto-periodo">Periodo</label>

          <select
            id="presupuesto-periodo"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            disabled={guardando}
            required
          >
            <option value="mensual">Mensual</option>
            <option value="anual">Anual</option>
          </select>

          <small className="presupuesto-formulario-ayuda">
            El gasto consumido se calculará automáticamente según el periodo.
          </small>
        </div>
      </div>

      {error && (
        <p className="presupuesto-formulario-error" role="alert">
          {error}
        </p>
      )}

      <div className="presupuesto-formulario-acciones">
        <button
          type="submit"
          className="presupuesto-formulario-guardar"
          disabled={guardando || categoriasGasto.length === 0}
        >
          {guardando
            ? "Guardando..."
            : modoEdicion
              ? "Guardar cambios"
              : "Crear presupuesto"}
        </button>

        {modoEdicion && (
          <button
            type="button"
            className="presupuesto-formulario-cancelar"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
