import { useEffect, useState } from 'react'
import Auth from './components/auth/Auth'
import { supabase } from './lib/supabase'
import Panel from './components/layout/Panel'
import WelcomeView from './views/auth/WelcomeView'
import './tema.css'

function App() {
  const [session, setSession] = useState(null)
  const [cargando, setCargando] = useState(true)
  // 'inicio', 'login' o 'registro'
  const [vista, setVista] = useState('inicio')

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
      setCargando(false)
      if (nuevaSesion) setVista('inicio')
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // Sin sesión se usa siempre el modo claro
  const tema = session?.user.user_metadata?.tema === 'dark' ? 'dark' : 'light'

  useEffect(() => {
    document.documentElement.dataset.theme = tema
  }, [tema])

  if (cargando) return <p>Cargando...</p>

  if (!session) {
    if (vista === 'inicio') {
      return (
        <WelcomeView
          onRegistro={() => setVista('registro')}
          onLogin={() => setVista('login')}
        />
      )
    }

    return (
      <Auth
        key={vista}
        modo={vista}
        onCambiarModo={setVista}
        onVolver={() => setVista('inicio')}
      />
    )
  }

  return <Panel email={session.user.email} />
}

export default App