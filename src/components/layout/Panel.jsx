import { Suspense, lazy, useState } from "react";

import Sidebar from "./Sidebar";
import { supabase } from "../../lib/supabase";
import ErrorBoundary from "./ErrorBoundary";
import "./Panel.css";

// Cada sección se descarga solo cuando se abre.
const Resumen = lazy(() => import("../../views/resumen/Resumen"));
const Historial = lazy(() => import("../../views/historial/Historial"));
const IngresosGastos = lazy(() =>
  import("../../views/ingresos-gastos/IngresosGastos")
);
const Presupuestos = lazy(() =>
  import("../../views/presupuestos/Presupuestos")
);
const Categorias = lazy(() => import("../../views/categorias/Categorias"));
const Bancos = lazy(() => import("../../views/bancos/Bancos"));
const Objetivos = lazy(() => import("../../views/objetivos/Objetivos"));
const Inversiones = lazy(() => import("../../views/inversiones/Inversiones"));
const Cuenta = lazy(() => import("../../views/cuenta/Cuenta"));

export default function Panel({ email }) {
  const [seccion, setSeccion] = useState("Resumen");

  return (
    <div className="panel">
      <Sidebar
        seccion={seccion}
        onCambiarSeccion={setSeccion}
        onCerrarSesion={() => supabase.auth.signOut()}
      />

      <main className="panel-contenido">
        <h1>{seccion}</h1>

        {/* Con key, el error de una sección se limpia al cambiar de sección */}
        <ErrorBoundary key={seccion}>
          <Suspense fallback={<p>Cargando...</p>}>
            {seccion === "Resumen" && <Resumen />}
            {seccion === "Ingresos y gastos" && <IngresosGastos />}
            {seccion === "Historial" && <Historial />}
            {seccion === "Presupuestos" && <Presupuestos />}
            {seccion === "Objetivos" && <Objetivos />}
            {seccion === "Inversiones" && <Inversiones />}
            {seccion === "Categorías" && <Categorias />}
            {seccion === "Bancos" && <Bancos />}
            {seccion === "Cuenta" && <Cuenta email={email} />}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  );
}