import { useEffect, useState } from 'react'
import Auth from './components/Auth'
import { supabase } from './lib/supabase'

function App() {
  const [session, setSession] = useState(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSession(nuevaSesion)
      setCargando(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (cargando) return <p>Cargando...</p>
  if (!session) return <Auth />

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