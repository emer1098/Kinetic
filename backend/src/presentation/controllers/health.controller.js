import { checkDatabaseStatus } from '../../cross_cutting/config/database.js'
import { ACADEMIC_PERIOD } from '../../cross_cutting/config/academic-period.js'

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
      academicPeriod: ACADEMIC_PERIOD,
      database: dbStatus,
    })
  }
}

export const healthController = new HealthController()
