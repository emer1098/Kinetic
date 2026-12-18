import { teacherRepository } from '../../data_access/repositories/teacher.repository.js'
import { userRepository } from '../../data_access/repositories/user.repository.js'

async function validateAccount(userId) {
  if (!userId) return
  const account = await userRepository.findById(userId)
  if (account?.role !== 'docente') {
    throw Object.assign(new Error('Selecciona una cuenta con rol Docente.'), { statusCode: 400 })
  }
}

export class TeacherService {
  async listTeachers(limit = 50, skip = 0) {
    const [data, total] = await Promise.all([
      teacherRepository.findAll({}, limit, skip),
      teacherRepository.count(),
    ])
    return { data, total }
  }

  async getTeacherById(id) {
    const teacher = await teacherRepository.findById(id)
    if (!teacher) {
      const error = new Error('Docente no encontrado')
      error.statusCode = 404
      throw error
    }
    return teacher
  }

  async createTeacher(teacherData) {
    if (!teacherData.code || !teacherData.name) {
      const error = new Error('El código y el nombre del docente son obligatorios')
      error.statusCode = 400
      throw error
    }

    const existing = await teacherRepository.findByCode(teacherData.code)
    if (existing) {
      const error = new Error(`El código de docente "${teacherData.code}" ya está en uso`)
      error.statusCode = 409
      throw error
    }

    await validateAccount(teacherData.userId)
    return teacherRepository.create(teacherData)
  }

  async updateTeacher(id, updateData) {
    await validateAccount(updateData.userId)
    const updated = await teacherRepository.update(id, updateData)
    if (!updated) {
      const error = new Error('Docente no encontrado')
      error.statusCode = 404
      throw error
    }
    return updated
  }

  async deleteTeacher(id) {
    const deleted = await teacherRepository.delete(id)
    if (!deleted) {
      const error = new Error('Docente no encontrado')
      error.statusCode = 404
      throw error
    }
    return true
  }
}

export const teacherService = new TeacherService()
