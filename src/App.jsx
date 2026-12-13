import { useEffect, useState } from 'react'
import Auth from './components/Auth'
import { supabase } from './lib/supabase'
import WelcomeView from './views/WelcomeView'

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

  return (
    <main>
      <p>Sesión iniciada como {session.user.email}</p>
      <button type="button" onClick={() => supabase.auth.signOut()}>
        Cerrar sesión
      </button>
    </main>
  )
}

export default App