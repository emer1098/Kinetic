export const CONNECTION_EVENT = 'kinetic:connection-error'

export const CONNECTION_NOTICES = {
  offline: {
    title: 'Sin conexión a internet',
    description: 'Revisa el Wi‑Fi o los datos de tu dispositivo.',
  },
  backend: {
    title: 'Backend no disponible',
    description: 'Comprueba que el servidor de Kinetic esté levantado e intenta de nuevo.',
  },
  database: {
    title: 'Base de datos desconectada',
    description: 'El backend responde. Comprueba la conexión de MongoDB.',
  },
}

export function connectionError(status, cause) {
  const { title, description } = CONNECTION_NOTICES[status]
  const error = new Error(title + '. ' + description, { cause })
  error.connectionStatus = status
  return error
}

export function healthConnectionStatus(health) {
  if (health?.status !== 'ok' && health?.status !== 'degraded') return 'backend'
  if (health.database?.connected === false) return 'database'
  return health.database?.connected === true ? 'ready' : 'backend'
}
