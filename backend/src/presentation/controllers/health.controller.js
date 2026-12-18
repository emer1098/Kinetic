import { checkDatabaseStatus } from '../../cross_cutting/config/database.js'

export class HealthController {
  check(_req, res) {
    const dbStatus = checkDatabaseStatus()
    res.set('Cache-Control', 'no-store')
    res.json({
      status: dbStatus.connected ? 'ok' : 'degraded',
      stack: 'MERN (MongoDB + Express + React + Node.js)',
      language: 'JavaScript puro',
      architecture: 'N-Capas (Presentación, Negocio, Acceso a Datos, Dominio, Infraestructura)',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbStatus,
    })
  }
}

export const healthController = new HealthController()
