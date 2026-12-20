import { Suspense, lazy } from 'react'
import ErrorBoundary from './components/layout/ErrorBoundary'
import ConfiguracionIncompleta from './components/layout/ConfiguracionIncompleta'

// App se carga después de comprobar la configuración, porque al importarla
// se crea el cliente de Supabase, que necesita las variables de entorno.
const App = lazy(() => import('./App.jsx'))

const VARIABLES = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY']

export default function Arranque() {
  const faltan = VARIABLES.filter((nombre) => !import.meta.env[nombre])

  if (faltan.length > 0) {
    return <ConfiguracionIncompleta faltan={faltan} />
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<p>Cargando...</p>}>
        <App />
      </Suspense>
    </ErrorBoundary>
  )
}