import { studentAttendanceRepository } from '../../data_access/repositories/academic.repository.js'
import { academicService } from './academic.service.js'

function normalizeDate(value) {
  const d = new Date(value)
  d.setUTCHours(0, 0, 0, 0)
  return d
}

export class StudentAttendanceService {
  async list({ courseId, date } = {}) {
    if (courseId && date) {
      return studentAttendanceRepository.findByCourseAndDate(courseId, normalizeDate(date))
    }
    if (courseId) return studentAttendanceRepository.findByCourse(courseId)
    return studentAttendanceRepository.findAll({}, 200, 0)
  }

  async recordSession({ courseId, period, date, sessionNumber, topic, marks }) {
    const { roster } = await academicService.getCourseWorkspace(courseId, period)
    const submittedIds = new Set(marks.map(({ studentId }) => String(studentId)))
    if (submittedIds.size !== marks.length || roster.length !== marks.length ||
        roster.some(({ _id }) => !submittedIds.has(String(_id)))) {
      const error = new Error('La lista de matriculados cambió. Actualiza el curso y vuelve a guardar.')
      error.statusCode = 409
      throw error
    }

    await studentAttendanceRepository.upsertSession(courseId, normalizeDate(date), {
      marks,
      sessionNumber,
      topic: topic?.trim() || '',
    })
    return { count: marks.length }
  }

}

export const studentAttendanceService = new StudentAttendanceService()
