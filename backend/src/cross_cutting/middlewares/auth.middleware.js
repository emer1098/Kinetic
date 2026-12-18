import jwt from 'jsonwebtoken'
import { getJwtSecret } from '../config/jwt.js'

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acceso no autorizado: Token no proporcionado' })
    return
  }

  const token = authHeader.substring(7)
  try {
    const decoded = jwt.verify(token, getJwtSecret())
    req.user = { id: decoded.sub, role: decoded.role }
    next()
  } catch {
    res.status(401).json({ error: 'Acceso no autorizado: Token inválido o expirado' })
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Permisos insuficientes para realizar esta operación' })
      return
    }
    next()
  }
}
