import { useEffect, useState } from "react";

import logoParaOscuro from "../../assets/logo_claro.png";
import logoParaClaro from "../../assets/logo_oscuro.png";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./Sidebar.css";

const ICONOS = {
  Resumen: "bi-speedometer2",
  "Ingresos y gastos": "bi-arrow-left-right",
  Historial: "bi-clock-history",
  Presupuestos: "bi-wallet2",
  Objetivos: "bi-bullseye",
  Inversiones: "bi-graph-up-arrow",
  Categorías: "bi-tags",
  Bancos: "bi-bank",
  Cuenta: "bi-person-circle",
};
const GRUPOS = [
  {
    titulo: "Día a día",
    opciones: ["Resumen", "Ingresos y gastos", "Historial"],
  },
  {
    titulo: "Planificación",
    opciones: ["Presupuestos", "Objetivos", "Inversiones"],
  },
  {
    titulo: "Configuración",
    opciones: ["Categorías", "Bancos", "Cuenta"],
  },
];

export default function Sidebar({ seccion, onCambiarSeccion, onCerrarSesion }) {
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    if (!menuAbierto) return;

    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function cerrarConEscape(evento) {
      if (evento.key === "Escape") {
        setMenuAbierto(false);
      }
    }

    window.addEventListener("keydown", cerrarConEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", cerrarConEscape);
    };
  }, [menuAbierto]);

  function cambiarSeccion(opcion) {
    onCambiarSeccion(opcion);
    setMenuAbierto(false);
  }

  async function cerrarSesion() {
    setMenuAbierto(false);
    await onCerrarSesion();
  }

  return (
    <>
      <header className="sidebar-movil-cabecera">
        <img
          src={logoParaClaro}
          alt="Gestión Finanzas"
          className="sidebar-logo para-claro"
        />

        <img
          src={logoParaOscuro}
          alt="Gestión Finanzas"
          className="sidebar-logo para-oscuro"
        />

        <button
          type="button"
          className={`sidebar-menu-boton ${menuAbierto ? "activo" : ""}`}
          aria-label={menuAbierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuAbierto}
          aria-controls="navegacion-principal"
          onClick={() => setMenuAbierto((actual) => !actual)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      {menuAbierto && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Cerrar menú de navegación"
          onClick={() => setMenuAbierto(false)}
        />
      )}

      <aside
        id="navegacion-principal"
        className={`sidebar ${menuAbierto ? "sidebar-abierto" : ""}`}
        aria-label="Navegación principal"
      >
        <img
          src={logoParaClaro}
          alt="Gestión Finanzas"
          className="sidebar-logo para-claro"
        />

        <img
          src={logoParaOscuro}
          alt="Gestión Finanzas"
          className="sidebar-logo para-oscuro"
        />

        <nav>
          {GRUPOS.map((grupo) => (
            <div key={grupo.titulo} className="sidebar-grupo">
              <h2>{grupo.titulo}</h2>

              <ul>
                {grupo.opciones.map((opcion) => (
                  <li key={opcion}>
                    <button
                      type="button"
                      className="sidebar-opcion"
                      aria-current={opcion === seccion ? "page" : undefined}
                      onClick={() => cambiarSeccion(opcion)}
                    >
                      <i
                        className={`bi ${ICONOS[opcion]}`}
                        aria-hidden="true"
                      />
                      <span>{opcion}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <button
          type="button"
          className="sidebar-opcion sidebar-salir"
          onClick={cerrarSesion}
        >
          <i className="bi bi-box-arrow-right" aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </aside>
    </>
  );
}
