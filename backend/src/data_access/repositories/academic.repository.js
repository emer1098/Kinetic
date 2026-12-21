import { BaseRepository } from './base.repository.js'
import {
  CourseModel,
  SubjectModel,
  EnrollmentModel,
  EvaluationModel,
  GradeModel,
  StudentAttendanceModel,
} from '../../domain/models/index.js'

function attendanceDay(date) {
  return { $gte: date, $lt: new Date(date.getTime() + 86_400_000) }
}

class SubjectRepository extends BaseRepository {
  constructor() {
    super(SubjectModel)
  }

  async findOrCreateForCourse(course) {
    const code = 'CURSO-' + course._id
    return this.model.findOneAndUpdate(
      { code },
      { $setOnInsert: { name: course.name, courseId: course._id } },
      { returnDocument: 'after', upsert: true, runValidators: true }
    ).lean()
  }
}

export class EvaluationRepository extends BaseRepository {
  constructor() {
    super(EvaluationModel)
  }

  async findOrCreate(id, data) {
    return this.model.findOneAndUpdate(
      { _id: id },
      { $setOnInsert: data },
      { returnDocument: 'after', upsert: true, runValidators: true }
    ).lean()
  }

  async findBySubject(subjectId) {
    return this.findBySubjects([subjectId])
  }

  async findBySubjects(subjectIds) {
    return this.model.find({ subjectId: { $in: subjectIds } }).sort({ order: 1, createdAt: 1, _id: 1 }).lean()
  }
}

export class GradeRepository extends BaseRepository {
  constructor() {
    super(GradeModel)
  }

  async findByStudent(studentId) {
    return this.model.find({ studentId }).lean()
  }

  async findByEvaluationIds(evaluationIds, studentIds) {
    const filter = { evaluationId: { $in: evaluationIds } }
    if (studentIds) filter.studentId = { $in: studentIds }
    return this.model.find(filter).lean()
  }

  async upsertByStudentAndEvaluation(studentId, evaluationId, data) {
    return this.model
      .findOneAndUpdate(
        { studentId, evaluationId },
        { studentId, evaluationId, ...data },
        { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
      )
      .lean()
  }
}

export class StudentAttendanceRepository extends BaseRepository {
  constructor() {
    super(StudentAttendanceModel)
  }

  async findByCourseAndDate(courseId, date) {
    return this.model.find({ courseId, date: attendanceDay(date) }).sort({ updatedAt: -1 }).lean()
  }

  async findByStudent(studentId) {
    return this.model.find({ studentId }).sort({ date: -1 }).lean()
  }

  async findByCourse(courseId, studentIds) {
    const filter = { courseId }
    if (studentIds) filter.studentId = { $in: studentIds }
    return this.model.find(filter).sort({ date: -1 }).lean()
  }

  async upsertRecord(studentId, courseId, date, data) {
    return this.model
      .findOneAndUpdate(
        { studentId, courseId, date: attendanceDay(date) },
        { $set: data, $setOnInsert: { date } },
        { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
      )
      .lean()
  }

  async upsertSession(courseId, date, { marks, sessionNumber, topic }) {
    await this.model.bulkWrite(marks.map(({ studentId, status }) => ({
      updateOne: {
        filter: { studentId, courseId, date: attendanceDay(date) },
        update: { $set: { status, sessionNumber, topic }, $setOnInsert: { date } },
        upsert: true,
      },
    })))
  }
}

export class EnrollmentRepository extends BaseRepository {
  constructor() {
    super(EnrollmentModel)
  }

  async findByStudent(studentId, period) {
    const filter = period ? { studentId, period } : { studentId }
    return this.model.find(filter).lean()
  }

  async findByCourse(courseId, period) {
    const filter = period ? { courseId, period } : { courseId }
    return this.model.find(filter).lean()
  }

  async findByStudentCoursePeriod(studentId, courseId, period) {
    return this.model.findOne({ studentId, courseId, period }).lean()
  }

  async enroll(studentId, courseId, period) {
    try {
      await this.create({ studentId, courseId, period })
      return true
    } catch (error) {
      if (error.code === 11000 && await this.findByStudentCoursePeriod(studentId, courseId, period)) {
        return false
      }
      throw error
    }
  }
}

export const courseRepository = new BaseRepository(CourseModel)
export const subjectRepository = new SubjectRepository()
export const enrollmentRepository = new EnrollmentRepository()
export const evaluationRepository = new EvaluationRepository()
export const gradeRepository = new GradeRepository()
export const studentAttendanceRepository = new StudentAttendanceRepository()
