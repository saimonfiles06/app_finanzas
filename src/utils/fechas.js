// Fecha de hoy en la zona horaria local del navegador, con formato YYYY-MM-DD.
// No usar toISOString(): devuelve la fecha en UTC y, entre las 00:00 y las 02:00
// en España, daría el día anterior.
export function obtenerFechaActual() {
  const fecha = new Date()
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')

  return `${anio}-${mes}-${dia}`
}