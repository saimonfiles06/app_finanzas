import { useRef, useState } from 'react'
import { descargarCopiaSeguridad } from '../../services/copiaSeguridadService'
import {
  prepararRestauracion,
  restaurarCopia,
} from '../../services/restaurarCopiaService'
import './CopiaSeguridad.css'

const ETIQUETAS = {
  bancos: 'Bancos',
  categorias: 'Categorías',
  objetivos: 'Objetivos',
  presupuestos: 'Presupuestos',
  registros: 'Ingresos y gastos',
  aportaciones: 'Aportaciones',
  inversiones: 'Inversiones',
  traspasos: 'Traspasos',
  ajustes: 'Ajustes de saldo',
}

export default function CopiaSeguridad() {
  const selector = useRef(null)
  const [ocupado, setOcupado] = useState('')
  const [pendiente, setPendiente] = useState(null)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  async function ejecutar(accion, tarea) {
    setError('')
    setExito('')
    setOcupado(accion)

    try {
      await tarea()
    } catch (e) {
      setError(e.message)
    }
    setOcupado('')
  }

  function elegirFichero(e) {
    const fichero = e.target.files[0]
    // Permite volver a elegir el mismo fichero tras corregirlo.
    e.target.value = ''
    if (!fichero) return

    setPendiente(null)
    ejecutar('revisar', async () => {
      const datos = await prepararRestauracion(fichero)
      setPendiente({ nombre: fichero.name, datos })
    })
  }

  function confirmar() {
    ejecutar('restaurar', async () => {
      await restaurarCopia(pendiente.datos)
      setPendiente(null)
      setExito('Copia restaurada correctamente.')
    })
  }

  return (
    <div className="copia-seguridad">
      <p>Descarga un fichero .csv con todos los datos que has registrado.</p>
      <button
        type="button"
        className="boton"
        onClick={() => ejecutar('descargar', descargarCopiaSeguridad)}
        disabled={Boolean(ocupado)}
      >
        <i className="bi bi-download" aria-hidden="true" />{' '}
        {ocupado === 'descargar' ? 'Preparando...' : 'Descargar copia'}
      </button>

      <p>Restaura una copia en una cuenta que todavía no tenga datos.</p>
      <button
        type="button"
        className="boton copia-secundario"
        onClick={() => selector.current.click()}
        disabled={Boolean(ocupado)}
      >
        <i className="bi bi-upload" aria-hidden="true" />{' '}
        {ocupado === 'revisar' ? 'Revisando...' : 'Restaurar copia'}
      </button>
      <input
        ref={selector}
        type="file"
        accept=".csv,text/csv"
        onChange={elegirFichero}
        hidden
      />

      {pendiente && (
        <div className="copia-resumen">
          <p>
            <strong>{pendiente.nombre}</strong> contiene:
          </p>
          <ul>
            {Object.entries(ETIQUETAS)
              .filter(([clave]) => pendiente.datos[clave].length > 0)
              .map(([clave, etiqueta]) => (
                <li key={clave}>
                  {etiqueta}: {pendiente.datos[clave].length}
                </li>
              ))}
          </ul>
          <div className="copia-acciones">
            <button
              type="button"
              className="boton"
              onClick={confirmar}
              disabled={Boolean(ocupado)}
            >
              {ocupado === 'restaurar' ? 'Restaurando...' : 'Confirmar'}
            </button>
            <button
              type="button"
              className="boton copia-secundario"
              onClick={() => setPendiente(null)}
              disabled={Boolean(ocupado)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {error && <p role="alert">{error}</p>}
      {exito && <p role="status">{exito}</p>}
    </div>
  )
}