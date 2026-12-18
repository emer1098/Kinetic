import { ZodError } from 'zod'

export function globalErrorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Error de validación en la petición',
      details: err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })),
    })
    return
  }

  if (err.code === 11000) {
    res.status(409).json({
      error: 'Registro duplicado: ya existe una entidad con esos valores únicos',
    })
    return
  }

  const statusCode = err.statusCode || 500
  const message = statusCode === 500 ? 'Error interno del servidor' : err.message

  if (statusCode >= 500) {
    console.error('[Error en N-Capas]:', err)
  } else {
    console.warn(`[Petición cliente (${statusCode})]: ${err.message}`)
  }

  res.status(statusCode).json({
    error: message,
    ...(err.field ? { field: err.field } : {}),
  })
}
