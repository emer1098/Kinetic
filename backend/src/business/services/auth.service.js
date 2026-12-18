import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { userRepository } from '../../data_access/repositories/user.repository.js'
import { studentRepository } from '../../data_access/repositories/student.repository.js'
import { getJwtSecret, getJwtExpiresIn } from '../../cross_cutting/config/jwt.js'
import { buildStudentCode } from '../../cross_cutting/utils/student-code.js'
import {
  generateResetToken,
  hashResetToken,
  isMailConfigured,
  sendPasswordResetEmail,
  sendMagicLinkEmail,
} from '../../cross_cutting/utils/mailer.js'
import { magicLoginTokenRepository } from '../../data_access/repositories/magic-login-token.repository.js'

function requireProductionMail() {
  if (process.env.NODE_ENV === 'production' && !isMailConfigured()) {
    throw Object.assign(new Error('El envío de correos está temporalmente deshabilitado. Contacta al administrador.'), {
      statusCode: 503,
    })
  }
}

export class AuthService {
  async register(name, email, password, phone = '') {
    const existing = await userRepository.findByEmail(email)
    if (existing) {
      const error = new Error('El correo electrónico ya se encuentra registrado.')
      error.statusCode = 409
      throw error
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const newUser = await userRepository.create({
      name,
      email,
      passwordHash,
      phone: phone || '',
      // El autorregistro público nunca puede crear privilegios elevados.
      role: 'estudiante',
    })

    try {
      await studentRepository.create({
        userId: newUser._id,
        code: buildStudentCode(newUser._id),
        name,
        email,
        grade: '',
        status: 'active',
      })
    } catch (error) {
      // Si no se puede crear el expediente, la cuenta queda inservible:
      // se revierte para no dejar usuarios sin perfil académico.
      await userRepository.delete(newUser._id).catch(() => {})
      throw error
    }

    delete newUser.passwordHash
    return newUser
  }

  async login(email, password) {
    const user = await userRepository.findByEmailWithPassword(email)
    if (!user) {
      const error = new Error('Credenciales inválidas')
      error.statusCode = 401
      throw error
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash)
    if (!isMatch) {
      const error = new Error('Credenciales inválidas')
      error.statusCode = 401
      throw error
    }

    if (user.status && user.status !== 'active') {
      const error = new Error('La cuenta está inactiva. Contacta al administrador.')
      error.statusCode = 403
      throw error
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    )

    return {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }
  }

  async googleSignIn(credential) {
    const clientId = process.env.GOOGLE_CLIENT_ID
    if (!clientId) {
      const error = new Error('El inicio de sesión con Google no está configurado en el servidor.')
      error.statusCode = 503
      throw error
    }

    const client = new OAuth2Client(clientId)
    let payload
    try {
      const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId })
      payload = ticket.getPayload()
    } catch {
      const error = new Error('El token de Google no es válido o ha expirado.')
      error.statusCode = 401
      throw error
    }

    const email = String(payload?.email || '').trim().toLowerCase()
    if (!email) {
      const error = new Error('Google no devolvió un correo electrónico para esta cuenta.')
      error.statusCode = 401
      throw error
    }
    if (payload.email_verified === false) {
      const error = new Error('Tu correo de Google no está verificado.')
      error.statusCode = 403
      throw error
    }

    const name = String(payload?.name || 'Usuario Google').trim().slice(0, 100) || 'Usuario Google'

    let user = await userRepository.findByEmail(email)

    if (!user) {
      const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12)
      user = await userRepository.create({
        name,
        email,
        passwordHash,
        phone: '',
        // Misma regla que el registro público: nunca privilegios elevados.
        role: 'estudiante',
      })

      try {
        await studentRepository.create({
          userId: user._id,
          code: buildStudentCode(user._id),
          name: user.name,
          email,
          grade: '',
          status: 'active',
        })
      } catch (studentError) {
        await userRepository.delete(user._id).catch(() => {})
        throw studentError
      }
    } else if (user.status && user.status !== 'active') {
      const error = new Error('La cuenta está inactiva. Contacta al administrador.')
      error.statusCode = 403
      throw error
    }

    const token = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    )

    return {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }
  }

  async requestMagicLink(email) {
    requireProductionMail()
    // Respuesta genérica siempre: no revela si la cuenta existe.
    const genericMessage =
      'Si el correo puede recibir enlaces de acceso, recibirás uno en breve. Revisa tu bandeja de entrada.'

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (!cleanEmail) return { message: genericMessage }

    const token = generateResetToken()
    const tokenHash = hashResetToken(token)
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    await magicLoginTokenRepository.create({ email: cleanEmail, tokenHash, expiresAt })

    const origin = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '')
    const magicUrl = `${origin}/magic-login?token=${token}`

    try {
      await sendMagicLinkEmail({ to: cleanEmail, magicUrl })
    } catch (error) {
      console.error('[AuthService] No se pudo enviar el enlace mágico:', error)
    }

    return { message: genericMessage }
  }

  async consumeMagicLink(token) {
    const cleanToken = String(token || '').trim()
    const tokenDoc = await magicLoginTokenRepository.consume(hashResetToken(cleanToken))

    if (!tokenDoc) {
      const error = new Error('El enlace no es válido o ya fue utilizado. Solicita uno nuevo.')
      error.statusCode = 400
      throw error
    }
    if (!tokenDoc.expiresAt || tokenDoc.expiresAt.getTime() < Date.now()) {
      const error = new Error('El enlace ha caducado. Solicita uno nuevo.')
      error.statusCode = 400
      throw error
    }

    const email = String(tokenDoc.email || '').trim().toLowerCase()
    let user = await userRepository.findByEmail(email)

    if (!user) {
      const localPart = email.split('@')[0].replace(/[._-]+/g, ' ').trim()
      let name = localPart.charAt(0).toUpperCase() + localPart.slice(1)
      if (name.length < 2) name = `Usuario ${localPart || 'Nuevo'}`
      name = name.slice(0, 100)

      const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12)
      user = await userRepository.create({
        name,
        email,
        passwordHash,
        phone: '',
        // Registro por enlace verificado; nunca privilegios elevados.
        role: 'estudiante',
      })

      try {
        await studentRepository.create({
          userId: user._id,
          code: buildStudentCode(user._id),
          name: user.name,
          email,
          grade: '',
          status: 'active',
        })
      } catch (studentError) {
        await userRepository.delete(user._id).catch(() => {})
        throw studentError
      }
    } else if (user.status && user.status !== 'active') {
      const error = new Error('La cuenta está inactiva. Contacta al administrador.')
      error.statusCode = 403
      throw error
    }

    const tokenJwt = jwt.sign(
      { sub: user._id.toString(), role: user.role },
      getJwtSecret(),
      { expiresIn: getJwtExpiresIn() }
    )

    return {
      token: tokenJwt,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }
  }

  async getProfile(userId) {
    const user = await userRepository.findById(userId)
    if (!user) {
      const error = new Error('Usuario no encontrado')
      error.statusCode = 404
      throw error
    }
    return user
  }

  async forgotPassword(email) {
    requireProductionMail()
    // Respuesta genérica siempre: no revela si el correo existe ni su estado.
    const genericMessage =
      'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.'

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (!cleanEmail) return { message: genericMessage }

    const user = await userRepository.findByEmail(cleanEmail)
    if (!user || (user.status && user.status !== 'active')) {
      return { message: genericMessage }
    }

    const token = generateResetToken()
    const resetPasswordToken = hashResetToken(token)
    const resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000)
    await userRepository.update(user._id, { resetPasswordToken, resetPasswordExpires })

    const origin = (process.env.FRONTEND_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '')
    const resetUrl = `${origin}/reset-password?token=${token}`

    try {
      await sendPasswordResetEmail({ to: user.email, toName: user.name, resetUrl })
    } catch (error) {
      console.error('[AuthService] No se pudo enviar el correo de recuperación:', error)
    }

    return { message: genericMessage }
  }

  async resetPassword(token, password) {
    const hashedToken = hashResetToken(String(token || '').trim())
    const user = await userRepository.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    })

    if (!user) {
      const error = new Error(
        'El enlace de recuperación no es válido o ha caducado. Solicita uno nuevo.'
      )
      error.statusCode = 400
      throw error
    }

    const passwordHash = await bcrypt.hash(password, 12)
    await userRepository.update(user._id, {
      passwordHash,
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
    })

    return { message: 'Tu contraseña fue restablecida. Ya puedes iniciar sesión.' }
  }

  async recoverByIdentity(email, phone, newPassword) {
    if (process.env.NODE_ENV === 'production') {
      throw Object.assign(new Error('Usa la recuperación por correo o contacta al administrador.'), {
        statusCode: 403,
      })
    }

    const cleanEmail = String(email || '').trim().toLowerCase()
    const cleanPhone = String(phone || '').trim().replace(/\D/g, '')

    if (!cleanEmail) {
      const error = new Error('El correo institucional es obligatorio.')
      error.statusCode = 400
      throw error
    }

    if (!cleanPhone || cleanPhone.length !== 9) {
      const error = new Error('El número celular debe tener exactamente 9 dígitos.')
      error.statusCode = 400
      throw error
    }

    if (!newPassword || newPassword.length < 6) {
      const error = new Error('La nueva contraseña debe tener al menos 6 caracteres.')
      error.statusCode = 400
      throw error
    }

    const user = await userRepository.findByEmail(cleanEmail)
    if (!user || (user.status && user.status !== 'active')) {
      const error = new Error('No se encontró una cuenta activa con este correo institucional.')
      error.statusCode = 404
      throw error
    }

    const registeredPhone = String(user.phone || '').trim().replace(/\D/g, '')
    if (!registeredPhone || registeredPhone !== cleanPhone) {
      const error = new Error('El número celular no coincide con el expediente registrado de este estudiante.')
      error.statusCode = 400
      throw error
    }

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await userRepository.update(user._id, {
      passwordHash,
      $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
    })

    return { message: '¡Contraseña restablecida con éxito! Ya puedes ingresar con tu nueva clave.' }
  }
}

export const authService = new AuthService()
