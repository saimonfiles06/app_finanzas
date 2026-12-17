
import logoParaOscuro from "../../assets/logo_claro.png";
import logoParaClaro from "../../assets/logo_oscuro.png";
import "./Sidebar.css";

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
  return (
    <aside className="sidebar">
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

      <nav aria-label="Navegación principal">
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
                    onClick={() => onCambiarSeccion(opcion)}
                  >
                    {opcion}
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
        onClick={onCerrarSesion}
      >
        Cerrar sesión
      </button>
    </aside>
  );
}
