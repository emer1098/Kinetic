import mongoose from 'mongoose'

let isConnected = false

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI

  if (!mongoUri) {
    throw new Error('MONGODB_URI no está configurada en las variables de entorno.')
  }

  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    })
    isConnected = true
    console.log(`[Database] Conectado exitosamente a MongoDB: ${conn.connection.name}`)
    return conn
  } catch (error) {
    isConnected = false
    console.error('[Database] Error al conectar con MongoDB:', error)
    throw error
  }
}

export async function disconnectDB() {
  if (isConnected) {
    await mongoose.disconnect()
    isConnected = false
    console.log('[Database] Conexión a MongoDB cerrada.')
  }
}

export function getDatabaseStatus() {
  const state = mongoose.connection.readyState
  const states = ['desconectado', 'conectado', 'conectando', 'desconectando']
  return {
    status: states[state] || 'desconocido',
    connected: state === 1,
    state,
    database: mongoose.connection.name || null,
    host: mongoose.connection.host || null,
  }
}
