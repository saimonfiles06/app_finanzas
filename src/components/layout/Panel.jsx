
import { useState } from 'react'

import Sidebar from './Sidebar'
import { supabase } from '../../lib/supabase'

import Resumen from '../../views/resumen/Resumen'
import Historial from '../../views/historial/Historial'
import IngresosGastos from '../../views/ingresos-gastos/IngresosGastos'
import Presupuestos from '../../views/presupuestos/Presupuestos'
import Categorias from '../../views/categorias/Categorias'
import Bancos from '../../views/bancos/Bancos'
import Objetivos from '../../views/objetivos/Objetivos'
import Inversiones from '../../views/inversiones/Inversiones'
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

        {seccion === 'Resumen' && <Resumen />}
        {seccion === 'Ingresos y gastos' && <IngresosGastos />}
        {seccion === 'Historial' && <Historial />}
        {seccion === 'Presupuestos' && <Presupuestos />}
        {seccion === 'Objetivos' && <Objetivos />}
        {seccion === 'Inversiones' && <Inversiones />}
        {seccion === 'Categorías' && <Categorias />}
        {seccion === 'Bancos' && <Bancos />}
        {seccion === 'Cuenta' && <Cuenta email={email} />}
      </main>
    </div>
  )
}
