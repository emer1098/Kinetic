import { createHash } from 'node:crypto'
import {
  courseRepository,
  subjectRepository,
  enrollmentRepository,
  evaluationRepository,
  gradeRepository,
  studentAttendanceRepository,
} from '../../data_access/repositories/academic.repository.js'
import { studentRepository } from '../../data_access/repositories/student.repository.js'
import { userRepository } from '../../data_access/repositories/user.repository.js'

async function validateCourseTeacher(teacherUserId) {
  if (!teacherUserId) return
  const account = await userRepository.findById(teacherUserId)
  if (account?.role !== 'docente' || account.status === 'inactive') {
    throw Object.assign(new Error('Selecciona una cuenta docente activa.'), {
      statusCode: 400,
      field: 'teacherUserId',
    })
  }
}

export class AcademicService {
  async listCourses(limit = 50, skip = 0, filter = {}) {
    const [data, total] = await Promise.all([
      courseRepository.findAll(filter, limit, skip),
      courseRepository.count(filter),
    ])
    return { data, total }
  }

  async createCourse(course) {
    await validateCourseTeacher(course.teacherUserId)
    return courseRepository.create(course)
  }

  async updateCourse(courseId, changes) {
    await validateCourseTeacher(changes.teacherUserId)
    const update = { $set: changes }
    if (changes.teacherUserId !== undefined) update.$unset = { teacherId: 1 }
    const course = await courseRepository.update(courseId, update)
    if (!course) {
      throw Object.assign(new Error('El curso indicado ya no está disponible.'), { statusCode: 404 })
    }
    return course
  }

  async getCourseWorkspace(courseId, period) {
    const [course, subjects, enrollments] = await Promise.all([
      courseRepository.findById(courseId),
      subjectRepository.findAll({ courseId }, 0),
      enrollmentRepository.findByCourse(courseId, period),
    ])
    if (!course) {
      const error = new Error('El curso indicado ya no está disponible')
      error.statusCode = 404
      throw error
    }

    const students = await studentRepository.findByIds(enrollments.map(({ studentId }) => studentId))
    const roster = students
      .map(({ _id, code, name, status }) => ({ _id, code, name, status }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    return { course, period, subjects, roster }
  }

  async getCourseReport(courseId, period, { includeAttendance = false } = {}) {
    const workspace = await this.getCourseWorkspace(courseId, period)
    const studentIds = workspace.roster.map(({ _id }) => _id)
    const evaluations = await evaluationRepository.findBySubjects(workspace.subjects.map(({ _id }) => _id))
    const [grades, attendance] = await Promise.all([
      gradeRepository.findByEvaluationIds(evaluations.map(({ _id }) => _id), studentIds),
      includeAttendance ? studentAttendanceRepository.findByCourse(courseId, studentIds) : [],
    ])
    return {
      ...workspace,
      evaluations,
      grades: grades.map(({ studentId, evaluationId, score }) => ({ studentId, evaluationId, score })),
      ...(includeAttendance && { attendance: attendance.map(({ studentId, date, status }) => ({ studentId, date, status })) }),
    }
  }

  async createCourseEvaluation(courseId, { subjectId, title, weight }) {
    const course = await courseRepository.findById(courseId)
    if (!course) {
      throw Object.assign(new Error('El curso indicado ya no está disponible.'), { statusCode: 404 })
    }

    const subjects = await subjectRepository.findAll(subjectId ? { _id: subjectId, courseId } : { courseId }, 2)
    if ((subjectId && !subjects.length) || subjects.length > 1) {
      throw Object.assign(new Error('Selecciona una asignatura de este curso.'), { statusCode: 400 })
    }

    const subject = subjects[0] ?? await subjectRepository.findOrCreateForCourse(course)
    if (String(subject.courseId) !== String(course._id)) {
      throw Object.assign(new Error('No se pudo vincular la evaluación con este curso.'), { statusCode: 409 })
    }

    const data = { subjectId: subject._id, title, weight }
    // El mismo envío puede repetirse si la conexión falla después de guardar.
    const id = createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0, 24)
    const evaluations = await evaluationRepository.findBySubject(subject._id)
    const order = (evaluations.at(-1)?.order ?? 0) + 1
    return evaluationRepository.findOrCreate(id, { ...data, order })
  }

  async listEvaluations(subjectId) {
    if (subjectId) return evaluationRepository.findBySubject(subjectId)
    return evaluationRepository.findAll({}, 200, 0)
  }

}

export const academicService = new AcademicService()
