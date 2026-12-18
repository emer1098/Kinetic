const JWT_EXPIRES_IN = '8h'

/**
 * Capa transversal (backend) — Fuente única de la configuración JWT.
 * Centraliza la lectura del secreto para que servicios y middlewares
 * compartan exactamente la misma regla de validación.
 */
export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET no está configurada. Revisa el archivo backend/.env')
  }
  return secret
}

export function getJwtExpiresIn() {
  return JWT_EXPIRES_IN
}
