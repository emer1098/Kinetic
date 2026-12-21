const TOKEN_KEY = 'kinetic.authToken'

export function getTabSessionToken() {
  if (typeof window === 'undefined') return null
  try {
    return window.sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveTabSessionToken(token) {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token)
  } catch {
    throw new Error('Permite el almacenamiento del navegador para iniciar sesión en esta pestaña.')
  }
}

export function clearTabSessionToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY)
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
}
