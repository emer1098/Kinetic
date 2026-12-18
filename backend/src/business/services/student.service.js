import { studentRepository } from '../../data_access/repositories/student.repository.js'

export class StudentService {
  async listStudents(limit = 50, skip = 0) {
    const [data, total] = await Promise.all([
      studentRepository.findAll({}, limit, skip),
      studentRepository.count(),
    ])
    return { data, total }
  }

  async getStudentById(id) {
    const student = await studentRepository.findById(id)
    if (!student) {
      const error = new Error('Estudiante no encontrado')
      error.statusCode = 404
      throw error
    }
    return student
  }

  async createStudent(studentData) {
    if (!studentData.code || !studentData.name) {
      const error = new Error('El código y el nombre del estudiante son obligatorios')
      error.statusCode = 400
      throw error
    }

    const existing = await studentRepository.findByCode(studentData.code)
    if (existing) {
      const error = new Error(`El código de estudiante "${studentData.code}" ya está en uso`)
      error.statusCode = 409
      throw error
    }

    return studentRepository.create(studentData)
  }

  async updateStudent(id, updateData) {
    const updated = await studentRepository.update(id, updateData)
    if (!updated) {
      const error = new Error('Estudiante no encontrado')
      error.statusCode = 404
      throw error
    }
    return updated
  }

  async deleteStudent(id) {
    const deleted = await studentRepository.delete(id)
    if (!deleted) {
      const error = new Error('Estudiante no encontrado')
      error.statusCode = 404
      throw error
    }
    return true
  }
}

export const studentService = new StudentService()
