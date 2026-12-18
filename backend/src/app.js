import express from 'express'
import cors from 'cors'
import { apiRouter } from './presentation/routes/index.js'
import { globalErrorHandler } from './cross_cutting/middlewares/error.middleware.js'

export const app = express()

const allowedOrigins = process.env.FRONTEND_ORIGIN?.split(',') || ['http://localhost:3000']
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: '1mb' }))

// Enrutamiento principal de la API
app.use(apiRouter)

// Ruta no encontrada (404)
app.use((_req, res) => {
  res.status(404).json({ error: 'Recurso no encontrado en el servidor' })
})

// Middleware global de manejo de excepciones
app.use(globalErrorHandler)
