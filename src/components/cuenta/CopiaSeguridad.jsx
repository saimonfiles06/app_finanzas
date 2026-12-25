import { useRef, useState } from 'react'
import { descargarCopiaSeguridad } from '../../services/copiaSeguridadService'
import {
  importarRegistros,
  PLANTILLA,
  prepararImportacion,
  resumir,
} from '../../services/importarRegistrosService'
import './CopiaSeguridad.css'

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
})

const urlPlantilla = `data:text/csv;charset=utf-8,${encodeURIComponent(
  `\uFEFF${PLANTILLA}`
)}`

export default function CopiaSeguridad() {
  const selector = useRef(null)
  const [ocupado, setOcupado] = useState('')
  const [pendiente, setPendiente] = useState(null)
  const [incluirRepetidos, setIncluirRepetidos] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const resumen = pendiente && resumir(pendiente.analisis, incluirRepetidos)
  const sinSaldo = resumen?.saldos.some((s) => s.insuficiente)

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
    setIncluirRepetidos(false)
    ejecutar('revisar', async () => {
      const analisis = await prepararImportacion(fichero)
      setPendiente({ nombre: fichero.name, analisis })
    })
  }

  function confirmar() {
    ejecutar('importar', async () => {
      const total = await importarRegistros(pendiente.analisis, incluirRepetidos)
      setPendiente(null)
      setExito(`Registros importados: ${total}.`)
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

      <p>
        Importa tus ingresos y gastos desde un fichero .csv.{' '}
        <a href={urlPlantilla} download="plantilla-registros.csv">
          Descargar plantilla
        </a>
      </p>
      <button
        type="button"
        className="boton copia-secundario"
        onClick={() => selector.current.click()}
        disabled={Boolean(ocupado)}
      >
        <i className="bi bi-upload" aria-hidden="true" />{' '}
        {ocupado === 'revisar' ? 'Revisando...' : 'Importar registros'}
      </button>
      <input
        ref={selector}
        type="file"
        accept=".csv,text/csv"
        onChange={elegirFichero}
        hidden
      />

      {resumen && (
        <div className="copia-resumen">
          <p>
            <strong>{pendiente.nombre}</strong>, se va a importar:
          </p>
          <ul>
            <li>
              Ingresos: {resumen.ingresos.cantidad} (
              {euros.format(resumen.ingresos.total)})
            </li>
            <li>
              Gastos: {resumen.gastos.cantidad} (
              {euros.format(resumen.gastos.total)})
            </li>
            {resumen.nuevasCategorias.length > 0 && (
              <li>
                Categorías nuevas:{' '}
                {resumen.nuevasCategorias.map((c) => c.nombre).join(', ')}
              </li>
            )}
            {resumen.saldos.map((s) => (
              <li key={s.nombre}>
                {s.nombre}: {euros.format(s.antes)} → {euros.format(s.despues)}
                {s.insuficiente && ' (saldo insuficiente)'}
                {s.anteriores > 0 &&
                  `. Anteriores a la fecha inicial del banco (también cambian el saldo): ${s.anteriores}`}
              </li>
            ))}
          </ul>

          {resumen.repetidos > 0 && (
            <label className="copia-repetidos">
              <input
                type="checkbox"
                checked={incluirRepetidos}
                onChange={(e) => setIncluirRepetidos(e.target.checked)}
                disabled={Boolean(ocupado)}
              />
              Importar también los que ya existen ({resumen.repetidos})
            </label>
          )}

          <div className="copia-acciones">
            <button
              type="button"
              className="boton"
              onClick={confirmar}
              disabled={
                Boolean(ocupado) || sinSaldo || !resumen.registros.length
              }
            >
              {ocupado === 'importar' ? 'Importando...' : 'Confirmar'}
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