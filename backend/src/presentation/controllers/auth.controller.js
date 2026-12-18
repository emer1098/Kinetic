import { authService } from '../../business/services/auth.service.js'
import {
  registerDto,
  loginDto,
  googleSignInDto,
  magicLinkRequestDto,
  magicLinkConsumeDto,
  forgotPasswordDto,
  resetPasswordDto,
  recoverByIdentityDto,
} from '../../cross_cutting/dtos/validation.schemas.js'

export class AuthController {
  async register(req, res, next) {
    try {
      const validated = registerDto.parse(req.body)
      const user = await authService.register(
        validated.name,
        validated.email,
        validated.password,
        validated.phone,
      )
      res.status(201).json({
        message: 'Usuario registrado exitosamente',
        user,
      })
    } catch (error) {
      next(error)
    }
  }

  async login(req, res, next) {
    try {
      const validated = loginDto.parse(req.body)
      const result = await authService.login(validated.email, validated.password)
      res.json({
        message: 'Inicio de sesión exitoso',
        token: result.token,
        user: result.user,
      })
    } catch (error) {
      next(error)
    }
  }

  async google(req, res, next) {
    try {
      const validated = googleSignInDto.parse(req.body)
      const result = await authService.googleSignIn(validated.credential)
      res.json({
        message: 'Inicio de sesión exitoso',
        token: result.token,
        user: result.user,
      })
    } catch (error) {
      next(error)
    }
  }

  async requestMagicLink(req, res, next) {
    try {
      const validated = magicLinkRequestDto.parse(req.body)
      const result = await authService.requestMagicLink(validated.email)
      res.json({
        message: result.message,
      })
    } catch (error) {
      next(error)
    }
  }

  async consumeMagicLink(req, res, next) {
    try {
      const validated = magicLinkConsumeDto.parse(req.body)
      const result = await authService.consumeMagicLink(validated.token)
      res.json({
        message: 'Inicio de sesión exitoso',
        token: result.token,
        user: result.user,
      })
    } catch (error) {
      next(error)
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const validated = forgotPasswordDto.parse(req.body)
      const result = await authService.forgotPassword(validated.email)
      res.json({
        message: result.message,
      })
    } catch (error) {
      next(error)
    }
  }

  async resetPassword(req, res, next) {
    try {
      const validated = resetPasswordDto.parse(req.body)
      const result = await authService.resetPassword(validated.token, validated.password)
      res.json({
        message: result.message,
      })
    } catch (error) {
      next(error)
    }
  }

  async recoverByIdentity(req, res, next) {
    try {
      const validated = recoverByIdentityDto.parse(req.body)
      const result = await authService.recoverByIdentity(
        validated.email,
        validated.phone,
        validated.newPassword
      )
      res.json({
        message: result.message,
      })
    } catch (error) {
      next(error)
    }
  }

  async getProfile(req, res, next) {
    try {
      const user = await authService.getProfile(req.user.id)
      res.json({ user })
    } catch (error) {
      next(error)
    }
  }
}

export const authController = new AuthController()
