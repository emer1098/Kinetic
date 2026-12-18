import 'dotenv/config'
import { app } from './app.js'
import { initDatabaseConnection } from './cross_cutting/config/database.js'

const port = Number(process.env.PORT || 4000)

function connectDatabase() {
  initDatabaseConnection().catch((error) => {
    console.error('[Bootstrap] MongoDB no disponible:', error.message)
    if (process.env.MONGODB_URI) setTimeout(connectDatabase, 5000)
  })
}

app.listen(port, (error) => {
  if (error) {
    console.error('[Bootstrap] No se pudo levantar el backend:', error.message)
    process.exitCode = 1
    return
  }
  console.log(`[Servidor Node.js Express] Activo y escuchando en http://localhost:${port}`)
  console.log(`[Health Endpoint] http://localhost:${port}/health`)
  connectDatabase()
})
