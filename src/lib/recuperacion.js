// Recuerda que el usuario ha entrado desde el enlace de recuperación de
// contraseña. Se guarda en localStorage para que siga funcionando aunque
// falle el evento de Supabase, se recargue la página o se cierre la pestaña.
const CLAVE = 'app_finanzas_recuperando_password'

function parametros(texto) {
  return new URLSearchParams(texto.replace(/^[#?]/, ''))
}

export function urlEsDeRecuperacion(ubicacion) {
  return (
    parametros(ubicacion.hash || '').get('type') === 'recovery' ||
    parametros(ubicacion.search || '').get('type') === 'recovery'
  )
}

export function marcarRecuperacion() {
  try {
    localStorage.setItem(CLAVE, '1')
  } catch {
    // Sin almacenamiento disponible: se confía solo en el evento de Supabase.
  }
}

export function marcarSiEsRecuperacion(ubicacion = window.location) {
  if (urlEsDeRecuperacion(ubicacion)) marcarRecuperacion()
}

export function hayRecuperacionPendiente() {
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

export function limpiarRecuperacion() {
  try {
    localStorage.removeItem(CLAVE)
  } catch {
    // Nada que limpiar.
  }
}