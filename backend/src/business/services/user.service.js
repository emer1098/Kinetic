import bcrypt from 'bcryptjs'
import { userRepository } from '../../data_access/repositories/user.repository.js'

function duplicateEmailError() {
  const error = new Error('Este correo ya pertenece a otra cuenta. Usa otro correo o abre la cuenta existente.')
  error.statusCode = 409
  error.field = 'email'
  return error
}

function rethrowUserWriteError(error) {
  if (error.code === 11000 && (error.keyPattern?.email || error.keyValue?.email)) {
    throw duplicateEmailError()
  }
  throw error
}

function sanitize(user) {
  if (!user) return user
  const { passwordHash, ...safe } = user
  return safe
}

export class UserService {
  async listUsers(limit = 50, skip = 0) {
    const [data, total] = await Promise.all([
      userRepository.findAll({}, limit, skip),
      userRepository.count(),
    ])
    return { data: data.map(sanitize), total }
  }

  async createUser({ name, email, password, role = 'docente', status = 'active', phone = '' }) {
    const existing = await userRepository.findByEmail(email)
    if (existing) throw duplicateEmailError()

    const passwordHash = await bcrypt.hash(password, 12)
    const created = await userRepository.create({ name, email, passwordHash, role, status, phone }).catch(rethrowUserWriteError)
    return sanitize(created)
  }

  async updateUser(id, { name, email, role, status, password, phone }) {
    const updateData = {}
    if (name !== undefined) updateData.name = name
    if (email !== undefined) {
      const existing = await userRepository.findByEmail(email)
      if (existing && String(existing._id) !== String(id)) throw duplicateEmailError()
      updateData.email = email
    }
    if (role !== undefined) updateData.role = role
    if (status !== undefined) updateData.status = status
    if (phone !== undefined) updateData.phone = phone
    if (password) updateData.passwordHash = await bcrypt.hash(password, 12)

    const updated = await userRepository.update(id, updateData).catch(rethrowUserWriteError)
    if (!updated) {
      const error = new Error('Usuario no encontrado')
      error.statusCode = 404
      throw error
    }
    return sanitize(updated)
  }

  async deleteUser(id) {
    const deleted = await userRepository.delete(id)
    if (!deleted) {
      const error = new Error('Usuario no encontrado')
      error.statusCode = 404
      throw error
    }
    return true
  }
}

export const userService = new UserService()
