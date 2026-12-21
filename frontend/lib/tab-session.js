const SESSION_KEY = 'kinetic.tabSession'

export function getTabSessionId() {
  if (typeof window === 'undefined') return null
  try {
    const id = window.sessionStorage.getItem(SESSION_KEY)
    return /^[a-f0-9]{32}$/.test(id ?? '') ? id : null
  } catch {
    return null
  }
}

export function createTabSessionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function saveTabSessionId(id) {
  try {
    window.sessionStorage.setItem(SESSION_KEY, id)
  } catch {
    throw new Error('Permite el almacenamiento del navegador para iniciar sesión en esta pestaña.')
  }
}

export function clearTabSessionId() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // El almacenamiento de sesión ya no está accesible en esta pestaña.
  }
}

export function clearLegacySharedSession() {
  try {
    window.localStorage.removeItem('auth_token')
    window.localStorage.removeItem('auth_user')
  } catch {
    // Las sesiones anteriores no se utilizan para recuperar el acceso.
  }
  try {
    window.sessionStorage.removeItem('kinetic.authToken')
  } catch {
    // La cookie ya no depende del token guardado por la versión anterior.
  }
}
