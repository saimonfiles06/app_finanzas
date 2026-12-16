import { useEffect, useState } from "react";
import {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria,
} from "../../services/categoriasService";

import CategoriaFormulario from "../../components/categorias/CategoriaFormulario";
import CategoriaLista from "../../components/categorias/CategoriaLista";

import "./Categorias.css";

export default function Categorias() {
  const [categorias, setCategorias] = useState([]);
  const [categoriaEditando, setCategoriaEditando] = useState(null);
  const [categoriaEliminar, setCategoriaEliminar] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  // Cargar categorías al entrar en la vista.
  useEffect(() => {
    let activa = true;

    async function cargarCategorias() {
      try {
        setCargando(true);
        setError("");

        const datos = await listarCategorias();

        if (activa) {
          setCategorias(datos);
        }
      } catch (err) {
        if (activa) {
          setError(err.message || "No se pudieron cargar las categorías.");
        }
      } finally {
        if (activa) {
          setCargando(false);
        }
      }
    }

    cargarCategorias();

    return () => {
      activa = false;
    };
  }, []);

  // Crear o actualizar una categoría.
  async function handleGuardar(datos) {
    setError("");
    setMensaje("");

    if (categoriaEditando) {
      const actualizada = await actualizarCategoria(
        categoriaEditando.id,
        datos.nombre,
      );

      setCategorias((actuales) =>
        actuales.map((categoria) =>
          categoria.id === actualizada.id ? actualizada : categoria,
        ),
      );

      setCategoriaEditando(null);
      setMensaje("Categoría actualizada correctamente.");
    } else {
      const nueva = await crearCategoria(datos.nombre, datos.tipo);

      setCategorias((actuales) =>
        [...actuales, nueva].sort((a, b) =>
          a.nombre.localeCompare(b.nombre, "es"),
        ),
      );

      setMensaje("Categoría creada correctamente.");
    }
  }

  // Seleccionar una categoría para editar.
  function handleEditar(categoria) {
    setMensaje("");
    setError("");
    setCategoriaEditando(categoria);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Abrir confirmación de eliminación.
  function handleSolicitarEliminar(categoria) {
    setMensaje("");
    setError("");
    setCategoriaEliminar(categoria);
  }

  // Confirmar eliminación.
  async function handleEliminar() {
    if (!categoriaEliminar) return;

    try {
      setEliminando(true);
      setError("");

      await eliminarCategoria(categoriaEliminar.id);

      setCategorias((actuales) =>
        actuales.filter((categoria) => categoria.id !== categoriaEliminar.id),
      );

      setMensaje("Categoría eliminada correctamente.");
      setCategoriaEliminar(null);
    } catch (err) {
      setError(err.message || "No se pudo eliminar la categoría.");
    } finally {
      setEliminando(false);
    }
  }

  function handleCancelarEdicion() {
    setCategoriaEditando(null);
    setError("");
  }

  const ingresos = categorias.filter(
    (categoria) => categoria.tipo === "ingreso",
  );

  const gastos = categorias.filter((categoria) => categoria.tipo === "gasto");

  return (
    <div className="categorias">
      <header className="categorias-introduccion">
        <p>
          Organiza tus ingresos y gastos mediante categorías personalizadas.
        </p>
      </header>

      <section className="categorias-formulario-tarjeta">
        <CategoriaFormulario
          categoria={categoriaEditando}
          onGuardar={handleGuardar}
          onCancelar={handleCancelarEdicion}
        />
      </section>

      {mensaje && (
        <div className="categorias-mensaje-exito" role="status">
          {mensaje}
        </div>
      )}

      {error && !categoriaEliminar && (
        <div className="categorias-mensaje-error" role="alert">
          {error}
        </div>
      )}

      {cargando ? (
        <p className="categorias-estado">Cargando categorías...</p>
      ) : (
        <div className="categorias-listados">
          <CategoriaLista
            categorias={ingresos}
            tipo="ingreso"
            onEditar={handleEditar}
            onEliminar={handleSolicitarEliminar}
          />

          <CategoriaLista
            categorias={gastos}
            tipo="gasto"
            onEditar={handleEditar}
            onEliminar={handleSolicitarEliminar}
          />
        </div>
      )}

      {categoriaEliminar && (
        <div
          className="categorias-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !eliminando) {
              setCategoriaEliminar(null);
            }
          }}
        >
          <section
            className="categorias-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="categorias-modal-titulo"
          >
            <h2 id="categorias-modal-titulo">Eliminar categoría</h2>

            <p>
              ¿Seguro que quieres eliminar la categoría{" "}
              <strong>{categoriaEliminar.nombre}</strong>?
            </p>

            <p className="categorias-modal-aviso">
              Esta acción no se puede deshacer.
            </p>
            {error && (
              <div className="categorias-mensaje-error" role="alert">
                {error}
              </div>
            )}
            <div className="categorias-modal-acciones">
              <button
                type="button"
                className="categorias-modal-cancelar"
                onClick={() => setCategoriaEliminar(null)}
                disabled={eliminando}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="categorias-modal-confirmar"
                onClick={handleEliminar}
                disabled={eliminando}
              >
                {eliminando ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
