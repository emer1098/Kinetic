import { studentRepository } from '../../data_access/repositories/student.repository.js'
import { userRepository } from '../../data_access/repositories/user.repository.js'
import { buildStudentCode } from '../../cross_cutting/utils/student-code.js'
import {
  courseRepository,
  subjectRepository,
  evaluationRepository,
  gradeRepository,
  studentAttendanceRepository,
  enrollmentRepository,
} from '../../data_access/repositories/academic.repository.js'

const PASSING_SCORE = 10.5

const ATTENDANCE_LABELS = {
  present: 'Asistió',
  late: 'Tardanza',
  absent: 'Falta',
  excused: 'Justificada',
}

const toId = (value) => (value ? String(value) : '')

const notFoundError = () => {
  const error = new Error('No existe un expediente académico vinculado a esta cuenta.')
  error.statusCode = 404
  return error
}

export class StudentProfileService {
  async resolveStudent(userId) {
    const existing = await studentRepository.findByUserId(userId)
    if (existing) return existing

    // Compatibilidad: cuentas de estudiante creadas antes de vincular User↔Student
    // reciben su expediente de forma perezosa e idempotente.
    const user = await userRepository.findById(userId)
    if (!user || user.role !== 'estudiante') throw notFoundError()

    try {
      return await studentRepository.create({
        userId: user._id,
        code: buildStudentCode(user._id),
        name: user.name,
        email: user.email,
        grade: '',
        status: 'active',
      })
    } catch (error) {
      if (error?.code === 11000) {
        const created = await studentRepository.findByUserId(userId)
        if (created) return created
      }
      throw error
    }
  }

  async getProfile(userId) {
    const student = await this.resolveStudent(userId)
    const enrollments = await enrollmentRepository.findByStudent(student._id)
    const courses = await courseRepository.findByIds(enrollments.map((item) => item.courseId))
    const courseMap = new Map(courses.map((course) => [toId(course._id), course]))

    return {
      student,
      enrollments: enrollments
        .map((enrollment) => ({
          ...enrollment,
          course: courseMap.get(toId(enrollment.courseId)) || null,
        }))
        .sort((a, b) => (a.course?.name || '').localeCompare(b.course?.name || '')),
    }
  }

  async getGrades(userId) {
    const student = await this.resolveStudent(userId)
    const grades = await gradeRepository.findByStudent(student._id)
    const evaluations = await evaluationRepository.findByIds(
      grades.map((grade) => grade.evaluationId),
    )
    const evaluationMap = new Map(evaluations.map((evaluation) => [toId(evaluation._id), evaluation]))

    const subjects = await subjectRepository.findByIds(
      evaluations.map((evaluation) => evaluation.subjectId),
    )
    const subjectMap = new Map(subjects.map((subject) => [toId(subject._id), subject]))

    const courses = await courseRepository.findByIds(subjects.map((subject) => subject.courseId))
    const courseMap = new Map(courses.map((course) => [toId(course._id), course]))

    const bySubject = new Map()
    for (const grade of grades) {
      const evaluation = evaluationMap.get(toId(grade.evaluationId))
      if (!evaluation) continue
      const key = toId(evaluation.subjectId)
      if (!bySubject.has(key)) bySubject.set(key, [])
      bySubject.get(key).push(grade)
    }

    const subjectResults = []
    for (const [subjectId, subjectGrades] of bySubject.entries()) {
      const subject = subjectMap.get(subjectId)
      let weightedScore = 0
      let totalWeight = 0

      const items = subjectGrades.map((grade) => {
        const evaluation = evaluationMap.get(toId(grade.evaluationId))
        const weight = evaluation?.weight ?? 0
        weightedScore += (grade.score || 0) * weight
        totalWeight += weight
        return {
          evaluationId: toId(grade.evaluationId),
          title: evaluation?.title || 'Evaluación',
          type: evaluation?.type || 'practice',
          weight,
          score: grade.score,
          status: grade.status || 'on-time',
          feedback: grade.feedback || null,
        }
      })

      const average = totalWeight === 0 ? 0 : Number((weightedScore / totalWeight).toFixed(2))
      subjectResults.push({
        subjectId,
        subjectName: subject?.name || 'Asignatura',
        subjectCode: subject?.code || '',
        courseName: courseMap.get(toId(subject?.courseId))?.name || 'Sin curso',
        average,
        passed: average >= PASSING_SCORE,
        evaluations: items.sort((a, b) => a.title.localeCompare(b.title)),
      })
    }

    subjectResults.sort((a, b) => a.subjectName.localeCompare(b.subjectName))

    const overallAverage =
      subjectResults.length === 0
        ? null
        : Number(
            (
              subjectResults.reduce((sum, subject) => sum + subject.average, 0) /
              subjectResults.length
            ).toFixed(2),
          )

    return { student, subjects: subjectResults, overallAverage, passingScore: PASSING_SCORE }
  }

  async getAttendance(userId) {
    const student = await this.resolveStudent(userId)
    const records = await studentAttendanceRepository.findByStudent(student._id)
    const courses = await courseRepository.findByIds(records.map((record) => record.courseId))
    const courseMap = new Map(courses.map((course) => [toId(course._id), course]))

    const byCourse = new Map()
    for (const record of records) {
      const key = toId(record.courseId)
      if (!byCourse.has(key)) byCourse.set(key, [])
      byCourse.get(key).push(record)
    }

    const courseResults = []
    for (const [courseId, courseRecords] of byCourse.entries()) {
      const counts = { present: 0, late: 0, absent: 0, excused: 0 }
      for (const record of courseRecords) {
        if (counts[record.status] !== undefined) counts[record.status] += 1
      }
      const total = courseRecords.length
      const attended = counts.present + counts.late
      courseResults.push({
        courseId,
        courseName: courseMap.get(courseId)?.name || 'Curso',
        rate: total === 0 ? 0 : Math.round((attended / total) * 100),
        total,
        counts,
        records: courseRecords
          .map((record) => ({
            ...record,
            statusLabel: ATTENDANCE_LABELS[record.status] || record.status,
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date)),
      })
    }

    courseResults.sort((a, b) => a.courseName.localeCompare(b.courseName))

    const total = records.length
    const attended = records.filter(
      (record) => record.status === 'present' || record.status === 'late',
    ).length

    return {
      student,
      courses: courseResults,
      summary: {
        total,
        attended,
        rate: total === 0 ? 0 : Math.round((attended / total) * 100),
      },
    }
  }
}

export const studentProfileService = new StudentProfileService()
