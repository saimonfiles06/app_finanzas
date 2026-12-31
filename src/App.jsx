import { useEffect, useState } from "react";
import Auth from "./components/auth/Auth";
import RecuperarPassword from "./components/auth/RecuperarPassword";
import NuevaPassword from "./components/auth/NuevaPassword";
import { supabase } from "./lib/supabase";
import {
  hayRecuperacionPendiente,
  limpiarRecuperacion,
  marcarRecuperacion,
} from "./lib/recuperacion";
import { obtenerTema } from "./services/perfilService";
import Panel from "./components/layout/Panel";
import WelcomeView from "./views/auth/WelcomeView";
import "./tema.css";
import { SpeedInsights } from "@vercel/speed-insights/react"; //Analíticas Vercel
function App() {
  const [session, setSession] = useState(null);
  const [cargando, setCargando] = useState(true);
  // 'inicio', 'login', 'registro' o 'recuperar'
  const [vista, setVista] = useState("inicio");
  // true al entrar desde el enlace del correo de recuperación. Empieza en
  // true si la marca se guardó antes (recarga de página o evento perdido).
  const [recuperando, setRecuperando] = useState(hayRecuperacionPendiente);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento, nuevaSesion) => {
      setSession(nuevaSesion);
      setCargando(false);
      if (evento === "PASSWORD_RECOVERY") {
        marcarRecuperacion();
        setRecuperando(true);
      }
      if (!nuevaSesion) {
        limpiarRecuperacion();
        setRecuperando(false);
      }
      if (nuevaSesion) setVista("inicio");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // El modo se guarda en el perfil. Sin sesión se usa siempre el modo claro.
  const usuarioId = session?.user.id;

  useEffect(() => {
    let activo = true;

    async function aplicarTema() {
      const tema = usuarioId ? await obtenerTema() : "light";
      if (activo) document.documentElement.dataset.theme = tema;
    }

    aplicarTema();
    return () => {
      activo = false;
    };
  }, [usuarioId]);

  if (cargando) return <p>Cargando...</p>;

  if (session && recuperando) {
    return <NuevaPassword onTerminar={() => setRecuperando(false)} />;
  }

  if (!session) {
    if (vista === "recuperar") {
      return <RecuperarPassword onVolver={() => setVista("login")} />;
    }

    if (vista === "inicio") {
      return (
        <WelcomeView
          onRegistro={() => setVista("registro")}
          onLogin={() => setVista("login")}
        />
      );
    }

    return (
      <Auth
        key={vista}
        modo={vista}
        onCambiarModo={setVista}
        onVolver={() => setVista("inicio")}
      />
    );
  }
  <SpeedInsights />;
  return <Panel email={session.user.email} />;
}

export default App;
