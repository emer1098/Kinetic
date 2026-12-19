import { Router } from 'express'
import { authController } from '../controllers/auth.controller.js'
import { authenticate } from '../../cross_cutting/middlewares/auth.middleware.js'
import { rateLimit } from '../../cross_cutting/middlewares/rate-limit.middleware.js'

export const authRouter = Router()

const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Demasiadas solicitudes de recuperación. Intenta de nuevo en unos minutos.',
})

const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de restablecimiento. Intenta de nuevo en unos minutos.',
})

const googleSignInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Demasiados intentos de inicio de sesión con Google. Intenta de nuevo en unos minutos.',
})

const magicLinkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Demasiadas solicitudes de enlace de acceso. Intenta de nuevo en unos minutos.',
})

const magicLinkConsumeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de verificación. Intenta de nuevo en unos minutos.',
})

authRouter.post('/register', (_req, res) => {
  res.status(403).json({ error: 'Solicita una cuenta al administrador.' })
})
authRouter.post('/login', (req, res, next) => authController.login(req, res, next))
authRouter.post('/google', googleSignInLimiter, (req, res, next) => authController.google(req, res, next))
authRouter.post('/magic-link/request', magicLinkLimiter, (req, res, next) =>
  authController.requestMagicLink(req, res, next)
)
authRouter.post('/magic-link/consume', magicLinkConsumeLimiter, (req, res, next) =>
  authController.consumeMagicLink(req, res, next)
)
authRouter.post('/forgot-password', forgotPasswordLimiter, (req, res, next) =>
  authController.forgotPassword(req, res, next)
)
authRouter.post('/reset-password', resetPasswordLimiter, (req, res, next) =>
  authController.resetPassword(req, res, next)
)
authRouter.post('/recover-by-identity', resetPasswordLimiter, (req, res, next) =>
  authController.recoverByIdentity(req, res, next)
)
authRouter.get('/me', authenticate, (req, res, next) => authController.getProfile(req, res, next))
