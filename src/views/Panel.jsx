import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import { supabase } from '../lib/supabase'
import './Panel.css'

export default function Panel({ email }) {
  const [seccion, setSeccion] = useState('Resumen')

  return (
    <div className="panel">
      <Sidebar
        seccion={seccion}
        onCambiarSeccion={setSeccion}
        onCerrarSesion={() => supabase.auth.signOut()}
      />
      <main className="panel-contenido">
        <h1>{seccion}</h1>
        {seccion === 'Cuenta' && <p>Sesión iniciada como {email}</p>}
      </main>
    </div>
  )
}