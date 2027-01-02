import { useEffect, useState } from "react";
import Auth from "./components/auth/Auth";
import RecuperarPassword from "./components/auth/RecuperarPassword";
import NuevaPassword from "./components/auth/NuevaPassword";
import VerificarDobleFactor from "./components/auth/VerificarDobleFactor";
import ActivarDobleFactor from "./components/auth/ActivarDobleFactor";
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
  // Estado del segundo factor de la sesión actual:
  // 'verificar' (tiene 2FA y falta el código), 'activar' (aún no lo tiene),
  // 'ok' (ya verificado) o 'error'. Va unido al id del usuario para que
  // nunca se reutilice el estado de otra sesión.
  const [mfa, setMfa] = useState({ id: null, estado: null });

  const idSesion = session?.user.id;
  const estadoMfa = idSesion && mfa.id === idSesion ? mfa.estado : null;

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
        setMfa({ id: null, estado: null });
      }
      if (nuevaSesion) setVista("inicio");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Cada vez que entra un usuario se comprueba en qué punto del 2FA está.
  useEffect(() => {
    if (!idSesion) return;
    let activo = true;

    async function comprobar() {
      const { data, error } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!activo) return;

      let estado = "activar";
      if (error) estado = "error";
      else if (data.currentLevel === "aal2") estado = "ok";
      else if (data.nextLevel === "aal2") estado = "verificar";

      setMfa({ id: idSesion, estado });
    }

    comprobar();
    return () => {
      activo = false;
    };
  }, [idSesion]);

  function mfaListo() {
    setMfa({ id: idSesion, estado: "ok" });
  }

  // El modo se guarda en el perfil. Sin sesión (o sin el 2FA pasado) se usa
  // siempre el modo claro.
  const usuarioId = estadoMfa === "ok" ? idSesion : undefined;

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

  if (session && estadoMfa === null) return <p>Cargando...</p>;

  if (session && estadoMfa === "error") {
    return (
      <main className="auth">
        <section className="auth-card">
          <p role="alert">
            No se ha podido comprobar la verificación en dos pasos.
          </p>
          <button
            type="button"
            className="boton"
            onClick={() => supabase.auth.signOut()}
          >
            Cerrar sesión
          </button>
        </section>
      </main>
    );
  }

  // El código va antes que la nueva contraseña: la sesión del enlace de
  // recuperación no debe saltarse el segundo factor.
  if (session && estadoMfa === "verificar") {
    return <VerificarDobleFactor onListo={mfaListo} />;
  }

  if (session && recuperando) {
    return <NuevaPassword onTerminar={() => setRecuperando(false)} />;
  }

  if (session && estadoMfa === "activar") {
    return <ActivarDobleFactor onListo={mfaListo} />;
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