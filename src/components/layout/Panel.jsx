import { useState } from 'react'
import Sidebar from './Sidebar'
import { supabase } from '../../lib/supabase'
import Bancos from '../../views/bancos/Bancos'
import Categorias from '../../views/categorias/Categorias'
import Cuenta from '../../views/cuenta/Cuenta'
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
        {seccion === 'Bancos' && <Bancos />}
        {seccion === 'Categorías' && (
          <Categorias />
        )}
        {seccion === 'Cuenta' && <Cuenta email={email} />}
      </main>
    </div>
  )
}