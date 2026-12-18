import { connectDB, getDatabaseStatus } from '../../../../database/connection.js'

/**
 * Capa transversal (backend) — Punto único de conexión a MongoDB.
 * Delega en la capa de recursos de datos (`database/connection.js`) para
 * garantizar una sola instancia de Mongoose en todo el proceso.
 */
export async function initDatabaseConnection() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error('MONGODB_URI no está configurada. Revisa el archivo backend/.env')
  }

  try {
    const conn = await connectDB(uri)
    const name = conn?.connection?.name || getDatabaseStatus().database
    console.log(`[Database] Base de datos activa: ${name}`)
    return conn
  } catch (error) {
    console.error('[Database] No se pudo conectar a MongoDB:', error.message)
    throw error
  }
}

/**
 * Estado actual de la conexión a MongoDB.
 */
export function checkDatabaseStatus() {
  const { status, connected, database, host } = getDatabaseStatus()
  return { status, connected, database, host }
}
